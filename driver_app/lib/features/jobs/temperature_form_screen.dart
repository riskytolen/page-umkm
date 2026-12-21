import 'dart:typed_data';

import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import '../../core/widgets/app_button.dart';
import '../../core/widgets/app_card.dart';
import '../../core/widgets/evidence_picker.dart';
import '../../data/models/driver_job.dart';
import '../../state/app_state.dart';

class TemperatureFormScreen extends StatefulWidget {
  const TemperatureFormScreen({
    super.key,
    required this.job,
    required this.stage,
  });

  final DriverJob job;
  final String stage;

  @override
  State<TemperatureFormScreen> createState() => _TemperatureFormScreenState();
}

class _TemperatureFormScreenState extends State<TemperatureFormScreen> {
  final _tempController = TextEditingController();
  Uint8List? _photo;
  String? _error;

  @override
  void dispose() {
    _tempController.dispose();
    super.dispose();
  }

  String _temp(double value) {
    return value == value.roundToDouble()
        ? value.toStringAsFixed(0)
        : value.toStringAsFixed(1);
  }

  Future<void> _submit() async {
    final state = AppScope.of(context);
    final threshold = state.thresholdFor(widget.job.service);
    if (threshold == null) {
      setState(() => _error = 'Batas suhu layanan belum diatur admin.');
      return;
    }
    final raw = _tempController.text.trim().replaceAll(',', '.');
    final tempC = double.tryParse(raw);
    if (tempC == null || tempC < -80 || tempC > 80) {
      setState(
        () => _error = 'Masukkan nilai suhu yang valid (-80 s.d. 80°C).',
      );
      return;
    }
    if (_photo == null) {
      setState(() => _error = 'Foto termometer wajib diambil.');
      return;
    }
    final isDeviation = tempC < threshold.minC || tempC > threshold.maxC;
    final stageLabel = widget.stage == 'awal' ? 'awal' : 'tiba';
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text('Simpan suhu $stageLabel?'),
        content: Text(
          isDeviation
              ? 'Suhu ${_temp(tempC)}°C di luar ambang ${_temp(threshold.minC)}–${_temp(threshold.maxC)}°C. Hasil dicatat menyimpang dan menunggu keputusan admin sebelum langkah berikutnya.'
              : 'Suhu ${_temp(tempC)}°C sesuai ambang ${_temp(threshold.minC)}–${_temp(threshold.maxC)}°C.',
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

    final error = await state.submitTemperature(
      orderCode: widget.job.code,
      stage: widget.stage,
      tempC: tempC,
      photoBytes: _photo!,
    );
    if (!mounted) return;
    if (error != null) {
      setState(() => _error = error);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error), backgroundColor: AppColors.danger),
      );
      return;
    }

    final reading = state.readingFor(widget.job.code, widget.stage);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          reading?.isDeviation == true
              ? 'Suhu menyimpang tercatat. Menunggu keputusan admin sebelum lanjut.'
              : 'Suhu tersimpan dan sesuai ambang.',
        ),
      ),
    );
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final threshold = state.thresholdFor(widget.job.service);
    final existing = state.readingFor(widget.job.code, widget.stage);
    final isAwal = widget.stage == 'awal';

    return Scaffold(
      appBar: AppBar(
        title: Text(
          isAwal ? 'Suhu awal box' : 'Suhu tiba',
          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(18, 6, 18, 28),
        children: [
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Icon(
                      Icons.device_thermostat_rounded,
                      size: 18,
                      color: AppColors.info,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        '${widget.job.code} · ${widget.job.customerName}',
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  isAwal
                      ? 'Catat suhu box sebelum barang dimuat dan sebelum konfirmasi pickup.'
                      : 'Catat suhu box saat tiba di penerima sebelum konfirmasi drop-off.',
                  style: const TextStyle(
                    fontSize: 11,
                    height: 1.5,
                    color: AppColors.inkMuted,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          if (threshold == null)
            AppCard(
              color: AppColors.warnSoft,
              borderColor: const Color(0xFFF2DFB4),
              child: Text(
                'Batas suhu ${widget.job.service} belum diatur admin. Pencatatan suhu belum dapat dilakukan.',
                style: const TextStyle(
                  fontSize: 11,
                  height: 1.45,
                  color: AppColors.warnInk,
                  fontWeight: FontWeight.w600,
                ),
              ),
            )
          else
            AppCard(
              color: AppColors.brandSoft,
              borderColor: const Color(0xFFCDE9E1),
              padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 10),
              child: Text(
                'Ambang ${widget.job.service}: ${_temp(threshold.minC)} s.d. ${_temp(threshold.maxC)}°C',
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: AppColors.brandDeep,
                ),
              ),
            ),
          if (existing != null) ...[
            const SizedBox(height: 12),
            AppCard(
              color: AppColors.warnSoft,
              borderColor: const Color(0xFFF2DFB4),
              child: Text(
                'Suhu tahap ini sudah tercatat (${_temp(existing.tempC)}°C). Muat ulang bila status belum berubah.',
                style: const TextStyle(
                  fontSize: 11,
                  height: 1.45,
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
                  'Suhu terukur (°C)',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: AppColors.inkSoft,
                  ),
                ),
                const SizedBox(height: 7),
                TextField(
                  controller: _tempController,
                  keyboardType: const TextInputType.numberWithOptions(
                    decimal: true,
                    signed: true,
                  ),
                  enabled: threshold != null && existing == null,
                  decoration: const InputDecoration(
                    hintText: 'Contoh: -19.5 atau 3.5',
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          AppCard(
            child: EvidencePicker(
              label: 'Foto termometer',
              requiredPhoto: true,
              helper: 'Pastikan angka pada termometer terbaca jelas.',
              bytes: _photo,
              onChanged: threshold == null || existing != null
                  ? (_) {}
                  : (value) => setState(() {
                      _photo = value;
                      _error = null;
                    }),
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
            label: isAwal ? 'Simpan suhu awal' : 'Simpan suhu tiba',
            loading: state.busy,
            onPressed: threshold == null || existing != null ? null : _submit,
          ),
        ],
      ),
    );
  }
}
