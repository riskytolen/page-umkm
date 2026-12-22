import 'dart:typed_data';

import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import '../../core/widgets/app_button.dart';
import '../../core/widgets/app_card.dart';
import '../../core/widgets/evidence_picker.dart';
import '../../data/models/driver_job.dart';
import '../../state/app_state.dart';

class DropoffFormScreen extends StatefulWidget {
  const DropoffFormScreen({super.key, required this.job});

  final DriverJob job;

  @override
  State<DropoffFormScreen> createState() => _DropoffFormScreenState();
}

class _DropoffFormScreenState extends State<DropoffFormScreen> {
  late final TextEditingController _recipientController;
  final _noteController = TextEditingController();
  Uint8List? _photo;
  String? _error;

  @override
  void initState() {
    super.initState();
    _recipientController = TextEditingController(
      text: widget.job.recipientName,
    );
  }

  @override
  void dispose() {
    _recipientController.dispose();
    _noteController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final state = AppScope.of(context);
    final recipient = _recipientController.text.trim();
    if (recipient.isEmpty) {
      setState(() => _error = 'Nama penerima wajib diisi.');
      return;
    }
    if (_photo == null) {
      setState(() => _error = 'Foto serah terima wajib diambil.');
      return;
    }
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Konfirmasi drop-off?'),
        content: Text(
          'Barang diterima oleh $recipient. Status order akan menjadi Selesai dan bukti tersimpan.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Batal'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('Simpan drop-off'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;

    final error = await state.submitDropoff(
      orderCode: widget.job.code,
      recipientName: recipient,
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
      const SnackBar(
        content: Text('Job selesai. Bukti serah terima tersimpan.'),
      ),
    );
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final arrival = state.readingFor(widget.job.code, 'tiba');
    final tempAllowed = arrival?.allowed == true;
    final cashReady =
        !widget.job.isCod || state.receiptFor(widget.job.code) != null;
    final blockedReason = arrival == null
        ? 'Catat suhu tiba terlebih dahulu.'
        : arrival.blockedByDeviation
        ? 'Suhu tiba menyimpang dan menunggu keputusan admin.'
        : arrival.rejected
        ? 'Suhu tiba ditolak admin. Laporkan kendala bila barang tidak dapat diterima.'
        : !cashReady
        ? 'Catat uang COD yang diterima sebelum konfirmasi drop-off.'
        : null;
    final canSubmit = tempAllowed && cashReady;

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Konfirmasi drop-off',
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
                  widget.job.recipientName,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  '${widget.job.code} · ${widget.job.recipientAddress}',
                  style: const TextStyle(
                    fontSize: 10.5,
                    height: 1.45,
                    color: AppColors.inkMuted,
                  ),
                ),
                if (arrival != null) ...[
                  const SizedBox(height: 8),
                  Text(
                    'Suhu tiba ${arrival.tempC}°C · ${arrival.isDeviation ? 'Menyimpang (${arrival.decision ?? 'menunggu'})' : 'Sesuai ambang'}',
                    style: TextStyle(
                      fontSize: 10.5,
                      color: arrival.isDeviation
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
                  'Nama penerima',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: AppColors.inkSoft,
                  ),
                ),
                const SizedBox(height: 7),
                TextField(
                  controller: _recipientController,
                  enabled: canSubmit,
                  textCapitalization: TextCapitalization.words,
                  decoration: const InputDecoration(
                    hintText: 'Nama orang yang menerima barang',
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          AppCard(
            child: EvidencePicker(
              label: 'Foto serah terima',
              requiredPhoto: true,
              helper: 'Ambil foto barang saat diterima penerima.',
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
                  'Catatan drop-off (opsional)',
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
                    hintText: 'Contoh: diterima langsung oleh penerima',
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
            label: 'Simpan drop-off',
            loading: state.busy,
            onPressed: canSubmit ? _submit : null,
          ),
        ],
      ),
    );
  }
}
