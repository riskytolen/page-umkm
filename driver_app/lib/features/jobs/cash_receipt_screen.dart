import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';

import '../../core/theme/app_colors.dart';
import '../../core/widgets/app_button.dart';
import '../../core/widgets/app_card.dart';
import '../../data/models/driver_job.dart';
import '../../state/app_state.dart';

class CashReceiptScreen extends StatefulWidget {
  const CashReceiptScreen({super.key, required this.job});

  final DriverJob job;

  @override
  State<CashReceiptScreen> createState() => _CashReceiptScreenState();
}

class _CashReceiptScreenState extends State<CashReceiptScreen> {
  late final TextEditingController _amountController;
  final _noteController = TextEditingController();
  String? _error;

  @override
  void initState() {
    super.initState();
    _amountController = TextEditingController(text: '${widget.job.fare}');
  }

  @override
  void dispose() {
    _amountController.dispose();
    _noteController.dispose();
    super.dispose();
  }

  String _rupiah(int value) => NumberFormat.currency(
    locale: 'id_ID',
    symbol: 'Rp ',
    decimalDigits: 0,
  ).format(value);

  Future<void> _submit() async {
    final state = AppScope.of(context);
    final amount = int.tryParse(_amountController.text.trim());
    if (amount == null || amount <= 0) {
      setState(() => _error = 'Nominal uang diterima tidak valid.');
      return;
    }
    final different = amount != widget.job.fare;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Catat uang diterima?'),
        content: Text(
          '${_rupiah(amount)} dicatat diterima pada titik ${widget.job.codCollectionPoint}.'
          '${different ? ' Nominal berbeda ${_rupiah((amount - widget.job.fare).abs())} dari tagihan dan akan ditinjau Finance.' : ''}'
          ' Status pembayaran resmi tetap ditentukan Finance setelah verifikasi setoran.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Batal'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('Simpan catatan'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;

    final error = await state.recordCashReceipt(
      orderCode: widget.job.code,
      amount: amount,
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
        content: Text(
          'Uang diterima tercatat. Finance akan memverifikasi setoran.',
        ),
      ),
    );
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final amount = int.tryParse(_amountController.text.trim());
    final different = amount != null && amount > 0 && amount != widget.job.fare;
    final existing = state.receiptFor(widget.job.code);
    final canSubmit = existing == null;

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Catat uang diterima',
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
                  '${widget.job.code} · ${widget.job.customerName}',
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: _Info(
                        label: 'Tagihan',
                        value: _rupiah(widget.job.fare),
                      ),
                    ),
                    Expanded(
                      child: _Info(
                        label: 'Titik penagihan',
                        value: widget.job.codCollectionPoint,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          if (existing != null) ...[
            const SizedBox(height: 12),
            AppCard(
              color: AppColors.warnSoft,
              borderColor: const Color(0xFFF2DFB4),
              child: Text(
                'Uang untuk order ini sudah tercatat sebesar ${_rupiah(existing.amount)}. Satu order hanya dapat dicatat sekali.',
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
                  'Nominal uang diterima (Rp)',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: AppColors.inkSoft,
                  ),
                ),
                const SizedBox(height: 7),
                TextField(
                  controller: _amountController,
                  enabled: canSubmit,
                  keyboardType: TextInputType.number,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                  onChanged: (_) => setState(() => _error = null),
                  decoration: const InputDecoration(hintText: 'Contoh: 45000'),
                ),
                if (different) ...[
                  const SizedBox(height: 8),
                  Text(
                    'Selisih ${_rupiah((amount - widget.job.fare).abs())} dari tagihan. Finance akan meninjau selisih ini.',
                    style: const TextStyle(
                      fontSize: 10.5,
                      height: 1.4,
                      color: AppColors.warnInk,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 12),
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Catatan (opsional)',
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
                  maxLength: 500,
                  maxLines: 3,
                  decoration: const InputDecoration(
                    hintText: 'Contoh: dibayar tunai oleh penerima',
                    counterText: '',
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          const Text(
            'Driver hanya mencatat uang yang diterima. Status pembayaran resmi tetap ditentukan Finance setelah setoran diverifikasi.',
            style: TextStyle(
              fontSize: 10.5,
              height: 1.5,
              color: AppColors.inkMuted,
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
            label: 'Simpan catatan uang',
            loading: state.busy,
            onPressed: canSubmit ? _submit : null,
          ),
        ],
      ),
    );
  }
}

class _Info extends StatelessWidget {
  const _Info({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(fontSize: 9.5, color: AppColors.inkMuted),
        ),
        const SizedBox(height: 2),
        Text(
          value,
          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
        ),
      ],
    );
  }
}
