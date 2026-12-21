import 'dart:typed_data';

import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import '../../core/widgets/app_button.dart';
import '../../core/widgets/app_card.dart';
import '../../core/widgets/evidence_picker.dart';
import '../../data/models/field_data.dart';
import '../../state/app_state.dart';

class _ItemState {
  String? status;
  final TextEditingController note = TextEditingController();
  Uint8List? photo;
}

class P2HScreen extends StatefulWidget {
  const P2HScreen({super.key});

  @override
  State<P2HScreen> createState() => _P2HScreenState();
}

class _P2HScreenState extends State<P2HScreen> {
  final _odometerController = TextEditingController();
  final _noteController = TextEditingController();
  final _items = <String, _ItemState>{};
  Uint8List? _overallPhoto;
  String? _validationError;
  bool _initialized = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_initialized) return;
    _initialized = true;
    final state = AppScope.of(context);
    _odometerController.text =
        '${state.session?.driver.vehicle?.odometerKm ?? 0}';
    for (final item in state.applicableChecklist) {
      _items[item.code] = _ItemState();
    }
  }

  @override
  void dispose() {
    _odometerController.dispose();
    _noteController.dispose();
    for (final item in _items.values) {
      item.note.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    final state = AppScope.of(context);
    final vehicle = state.session?.driver.vehicle;
    if (vehicle == null) return;
    final checklist = state.applicableChecklist;
    if (checklist.isEmpty) {
      setState(() => _validationError = 'Checklist P2H belum tersedia.');
      return;
    }
    final odometer = int.tryParse(_odometerController.text.trim());
    if (odometer == null || odometer < 0) {
      setState(() => _validationError = 'Odometer tidak valid.');
      return;
    }
    final drafts = <P2HAnswerDraft>[];
    for (final item in checklist) {
      final entry = _items[item.code];
      if (entry == null || entry.status == null) {
        setState(() => _validationError = 'Semua item P2H wajib diperiksa.');
        return;
      }
      if (entry.status == 'Tidak baik' && entry.photo == null) {
        setState(
          () => _validationError =
              'Foto wajib diambil untuk setiap item yang ditandai Tidak baik.',
        );
        return;
      }
      drafts.add(
        P2HAnswerDraft(
          code: item.code,
          status: entry.status!,
          note: entry.note.text,
          photoBytes: entry.status == 'Tidak baik' ? entry.photo : null,
        ),
      );
    }
    setState(() => _validationError = null);

    final criticalFailed = checklist.where((item) {
      final entry = _items[item.code];
      return item.critical && entry?.status == 'Tidak baik';
    }).length;
    final nonCriticalFailed = checklist.where((item) {
      final entry = _items[item.code];
      return !item.critical && entry?.status == 'Tidak baik';
    }).length;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Simpan hasil P2H?'),
        content: Text(
          criticalFailed > 0
              ? 'Ada $criticalFailed item kritis yang tidak baik. Kendaraan akan diblokir sampai perbaikan dan pemeriksaan ulang lulus.'
              : nonCriticalFailed > 0
              ? 'Ada $nonCriticalFailed temuan non-kritis. Temuan dicatat untuk ditinjau admin.'
              : 'Semua item yang diperiksa dalam kondisi baik.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Batal'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('Simpan'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;

    final error = await state.submitP2H(
      odometerKm: odometer,
      answers: drafts,
      overallPhoto: _overallPhoto,
      note: _noteController.text,
    );
    if (!mounted) return;
    if (error != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error), backgroundColor: AppColors.danger),
      );
      return;
    }

    final result = state.todayP2h;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          result?.blocked == true
              ? 'P2H tersimpan. Item kritis gagal: kendaraan diblokir sampai pemeriksaan ulang lulus.'
              : result?.hasFindings == true
              ? 'P2H tersimpan dengan temuan non-kritis. Admin dapat meninjau catatannya.'
              : 'P2H tersimpan. Kendaraan lulus pemeriksaan.',
        ),
      ),
    );
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final vehicle = state.session?.driver.vehicle;
    final checklist = state.applicableChecklist;
    final previous = state.todayP2h;

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'P2H Kendaraan',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
        ),
      ),
      body: vehicle == null
          ? const Padding(
              padding: EdgeInsets.all(24),
              child: Center(
                child: Text(
                  'Kendaraan belum diatur admin. Hubungi admin sebelum pemeriksaan P2H.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 12,
                    height: 1.5,
                    color: AppColors.inkMuted,
                  ),
                ),
              ),
            )
          : ListView(
              padding: const EdgeInsets.fromLTRB(18, 6, 18, 28),
              children: [
                AppCard(
                  child: Row(
                    children: [
                      Container(
                        width: 38,
                        height: 38,
                        decoration: BoxDecoration(
                          color: AppColors.infoSoft,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Icon(
                          Icons.directions_car_outlined,
                          size: 20,
                          color: AppColors.info,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              vehicle.plate,
                              style: const TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              '${vehicle.type}${vehicle.coldChain ? ' · Cold chain' : ''} · ${vehicle.capacityKg.toStringAsFixed(vehicle.capacityKg % 1 == 0 ? 0 : 1)} kg',
                              style: const TextStyle(
                                fontSize: 10.5,
                                color: AppColors.inkMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                if (previous != null) ...[
                  const SizedBox(height: 10),
                  AppCard(
                    color: previous.blocked
                        ? AppColors.dangerSoft
                        : AppColors.warnSoft,
                    borderColor: previous.blocked
                        ? const Color(0xFFF3D3CB)
                        : const Color(0xFFF2DFB4),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 13,
                      vertical: 10,
                    ),
                    child: Text(
                      previous.blocked
                          ? 'Pemeriksaan terakhir: diblokir karena item kritis. Lakukan perbaikan lalu periksa ulang.'
                          : 'Pemeriksaan terakhir hari ini sudah tersimpan. Periksa ulang hanya bila ada perubahan kondisi.',
                      style: TextStyle(
                        fontSize: 10.5,
                        height: 1.4,
                        fontWeight: FontWeight.w600,
                        color: previous.blocked
                            ? AppColors.danger
                            : AppColors.warnInk,
                      ),
                    ),
                  ),
                ],
                const SizedBox(height: 14),
                const Text(
                  'Tandai kondisi kendaraan. Item kritis yang tidak baik memblokir perjalanan. Foto wajib untuk setiap temuan.',
                  style: TextStyle(
                    fontSize: 11.5,
                    height: 1.5,
                    color: AppColors.inkMuted,
                  ),
                ),
                const SizedBox(height: 12),
                AppCard(
                  padding: const EdgeInsets.all(13),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Odometer (km)',
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          color: AppColors.inkSoft,
                        ),
                      ),
                      const SizedBox(height: 7),
                      TextField(
                        controller: _odometerController,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(
                          hintText: 'Contoh: 32000',
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                if (checklist.isEmpty)
                  const AppCard(
                    child: Text(
                      'Checklist P2H belum tersedia. Hubungi admin.',
                      style: TextStyle(
                        fontSize: 11.5,
                        color: AppColors.inkMuted,
                      ),
                    ),
                  )
                else
                  ...checklist.map((item) {
                    final entry = _items[item.code]!;
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: _ChecklistCard(
                        item: item,
                        state: entry,
                        onChanged: () => setState(() {}),
                      ),
                    );
                  }),
                const SizedBox(height: 2),
                AppCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      EvidencePicker(
                        label: 'Foto kondisi kendaraan/box',
                        helper: 'Disarankan untuk bukti kondisi kendaraan.',
                        bytes: _overallPhoto,
                        onChanged: (value) =>
                            setState(() => _overallPhoto = value),
                      ),
                      const SizedBox(height: 14),
                      const Text(
                        'Catatan pemeriksaan (opsional)',
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          color: AppColors.inkSoft,
                        ),
                      ),
                      const SizedBox(height: 7),
                      TextField(
                        controller: _noteController,
                        maxLength: 500,
                        maxLines: 3,
                        decoration: const InputDecoration(
                          hintText: 'Tuliskan temuan atau tindak lanjut',
                          counterText: '',
                        ),
                      ),
                    ],
                  ),
                ),
                if (_validationError != null) ...[
                  const SizedBox(height: 10),
                  Text(
                    _validationError!,
                    style: const TextStyle(
                      fontSize: 11,
                      color: AppColors.danger,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ],
                const SizedBox(height: 16),
                AppButton(
                  label: 'Simpan P2H',
                  loading: state.busy,
                  onPressed: checklist.isEmpty ? null : _submit,
                ),
              ],
            ),
    );
  }
}

class _ChecklistCard extends StatelessWidget {
  const _ChecklistCard({
    required this.item,
    required this.state,
    required this.onChanged,
  });

  final P2HChecklistItem item;
  final _ItemState state;
  final VoidCallback onChanged;

  @override
  Widget build(BuildContext context) {
    final status = state.status;
    final options = item.critical
        ? const ['Baik', 'Tidak baik']
        : const ['Baik', 'Tidak baik', 'Tidak berlaku'];
    return AppCard(
      padding: const EdgeInsets.all(13),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text(
                  item.label,
                  style: const TextStyle(
                    fontSize: 12,
                    height: 1.4,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              if (item.critical) ...[
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 7,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.dangerSoft,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: const Text(
                    'Kritis',
                    style: TextStyle(
                      fontSize: 8.5,
                      fontWeight: FontWeight.w700,
                      color: AppColors.danger,
                    ),
                  ),
                ),
              ],
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: options.map((option) {
              final selected = status == option;
              final isBad = option == 'Tidak baik';
              final color = isBad ? AppColors.danger : AppColors.brandDeep;
              final background = isBad
                  ? AppColors.dangerSoft
                  : AppColors.brandSoft;
              return Expanded(
                child: Padding(
                  padding: EdgeInsets.only(
                    right: option == options.last ? 0 : 6,
                  ),
                  child: Material(
                    color: selected ? background : AppColors.surface,
                    borderRadius: BorderRadius.circular(10),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(10),
                      onTap: () {
                        state.status = option;
                        onChanged();
                      },
                      child: Container(
                        alignment: Alignment.center,
                        padding: const EdgeInsets.symmetric(vertical: 9),
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                            color: selected ? color : AppColors.lineStrong,
                            width: selected ? 1.4 : 1,
                          ),
                        ),
                        child: Text(
                          option,
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w700,
                            color: selected ? color : AppColors.inkSoft,
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              );
            }).toList(),
          ),
          if (status == 'Tidak baik') ...[
            const SizedBox(height: 11),
            TextField(
              controller: state.note,
              maxLength: 200,
              decoration: const InputDecoration(
                hintText: 'Catatan temuan (opsional)',
                counterText: '',
              ),
            ),
            const SizedBox(height: 10),
            EvidencePicker(
              label: 'Foto temuan',
              requiredPhoto: true,
              bytes: state.photo,
              onChanged: (value) {
                state.photo = value;
                onChanged();
              },
            ),
          ],
        ],
      ),
    );
  }
}
