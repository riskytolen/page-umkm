import 'dart:typed_data';

import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import '../../core/widgets/app_button.dart';
import '../../core/widgets/app_card.dart';
import '../../core/widgets/evidence_picker.dart';
import '../../data/models/driver_job.dart';
import '../../state/app_state.dart';

class PickupFormScreen extends StatefulWidget {
  const PickupFormScreen({super.key, required this.job});

  final DriverJob job;

  @override
  State<PickupFormScreen> createState() => _PickupFormScreenState();
}

class _PickupFormScreenState extends State<PickupFormScreen> {
  final _weightController = TextEditingController();
  final _noteController = TextEditingController();
  Uint8List? _photo;
  String? _error;

  @override
  void dispose() {
    _weightController.dispose();
    _noteController.dispose();
    super.dispose();
  }

  String _kg(double value) {
    return '${value.toStringAsFixed(value % 1 == 0 ? 0 : 2)} kg';
  }

  Future<void> _submit() async {
    final state = AppScope.of(context);
    final raw = _weightController.text.trim().replaceAll(',', '.');
    final weight = double.tryParse(raw);
    if (weight == null || weight <= 0 || weight > 10000) {
      setState(() => _error = 'Berat aktual tidak valid.');
      return;
    }
    if (_photo == null) {
      setState(() => _error = 'Foto barang wajib diambil.');
      return;
    }
    final difference = weight - widget.job.weightKg;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Konfirmasi pickup?'),
        content: Text(
          difference.abs() < 0.005
              ? 'Berat aktual ${_kg(weight)} sesuai pesanan. Status order akan menjadi Dalam pengantaran.'
              : 'Berat aktual ${_kg(weight)} berbeda ${_kg(difference.abs())} dari pesanan ${_kg(widget.job.weightKg)}. Selisih dicatat untuk ditinjau admin; tarif tidak diubah otomatis.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Batal'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('Simpan pickup'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;

    final error = await state.confirmPickup(
      orderCode: widget.job.code,
      actualWeightKg: weight,
      photoBytes: _photo!,
      note: _noteController.text,
    );
    if (!mounted) return;
    if (error != null) {
      setState(() => _error = error);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error), backgroundColor: AppColors.danger),
      );
      return;
    }

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Pickup tersimpan. Pengantaran dimulai.')),
    );
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final initial = state.readingFor(widget.job.code, 'awal');
    final ready = state.isReadyForDuty;
    final tempAllowed = initial?.allowed == true;
    final cashReady =
        !(widget.job.isCod && widget.job.codCollectionPoint == 'Pickup') ||
        state.receiptFor(widget.job.code) != null;
    final blockedReason = !ready
        ? 'Lengkapi Fit to Work dan P2H kendaraan hari ini di tab Cek sebelum pickup.'
        : initial == null
        ? 'Catat suhu awal box terlebih dahulu.'
        : initial.blockedByDeviation
        ? 'Suhu awal menyimpang dan menunggu keputusan admin.'
        : initial.rejected
        ? 'Suhu awal ditolak admin. Laporkan kendala bila barang tidak dapat diangkut.'
        : !cashReady
        ? 'Catat uang COD yang diterima sebelum konfirmasi pickup.'
        : null;
    final canSubmit = ready && tempAllowed && cashReady;

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Konfirmasi pickup',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(18, 6, 18, 28),
        children: [
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  widget.job.customerName,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  '${widget.job.code} · ${widget.job.pickupAddress}',
                  style: const TextStyle(
                    fontSize: 10.5,
                    height: 1.45,
                    color: AppColors.inkMuted,
                  ),
                ),
                const SizedBox(height: 9),
                Text(
                  'Berat pesanan ${_kg(widget.job.weightKg)}',
                  style: const TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: AppColors.inkSoft,
                  ),
                ),
                if (initial != null) ...[
                  const SizedBox(height: 4),
                  Text(
                    'Suhu awal ${initial.tempC}°C · ${initial.isDeviation ? 'Menyimpang (${initial.decision ?? 'menunggu'})' : 'Sesuai ambang'}',
                    style: TextStyle(
                      fontSize: 10.5,
                      color: initial.isDeviation
                          ? AppColors.danger
                          : AppColors.brandDeep,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ],
            ),
          ),
          if (blockedReason != null) ...[
            const SizedBox(height: 12),
            AppCard(
              color: AppColors.warnSoft,
              borderColor: const Color(0xFFF2DFB4),
              child: Text(
                blockedReason,
                style: const TextStyle(
                  fontSize: 11,
                  height: 1.45,
                  fontWeight: FontWeight.w600,
                  color: AppColors.warnInk,
                ),
              ),
            ),
          ],
          const SizedBox(height: 14),
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Berat aktual (kg)',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: AppColors.inkSoft,
                  ),
                ),
                const SizedBox(height: 7),
                TextField(
                  controller: _weightController,
                  keyboardType: const TextInputType.numberWithOptions(
                    decimal: true,
                  ),
                  enabled: canSubmit,
                  onChanged: (_) => setState(() => _error = null),
                  decoration: const InputDecoration(
                    hintText: 'Timbang barang lalu isi hasilnya',
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          AppCard(
            child: EvidencePicker(
              label: 'Foto barang',
              requiredPhoto: true,
              helper: 'Ambil foto barang yang akan diangkut dengan jelas.',
              bytes: _photo,
              onChanged: canSubmit
                  ? (value) => setState(() {
                      _photo = value;
                      _error = null;
                    })
                  : (_) {},
            ),
          ),
          const SizedBox(height: 12),
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Catatan pickup (opsional)',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: AppColors.inkSoft,
                  ),
                ),
                const SizedBox(height: 7),
                TextField(
                  controller: _noteController,
                  enabled: canSubmit,
                  maxLength: 1000,
                  maxLines: 3,
                  decoration: const InputDecoration(
                    hintText: 'Contoh: kemasan luar agak penyok',
                    counterText: '',
                  ),
                ),
              ],
            ),
          ),
          if (_error != null) ...[
            const SizedBox(height: 10),
            Text(
              _error!,
              style: const TextStyle(
                fontSize: 11,
                color: AppColors.danger,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
          const SizedBox(height: 16),
          AppButton(
            label: 'Simpan pickup',
            loading: state.busy,
            onPressed: canSubmit ? _submit : null,
          ),
        ],
      ),
    );
  }
}
