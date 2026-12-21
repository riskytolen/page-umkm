import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import '../../core/widgets/app_button.dart';
import '../../core/widgets/app_card.dart';
import '../../state/app_state.dart';

const List<({String key, String text})> fitToWorkQuestions = [
  (
    key: 'q1',
    text:
        'Saya merasa cukup sehat untuk mengemudi dan menangani barang hari ini.',
  ),
  (
    key: 'q2',
    text:
        'Saya cukup waspada; tidak mengantuk berat atau kelelahan yang mengganggu berkendara.',
  ),
  (
    key: 'q3',
    text:
        'Saya tidak berada di bawah pengaruh alkohol, obat, atau zat yang membuat saya tidak aman berkendara.',
  ),
  (
    key: 'q4',
    text:
        'Saya tidak mengalami keluhan saat ini yang mengganggu konsentrasi, penglihatan, atau kendali kendaraan.',
  ),
  (
    key: 'q5',
    text: 'Saya memahami tugas, kendaraan, dan prosedur pengiriman hari ini.',
  ),
];

class FitToWorkScreen extends StatefulWidget {
  const FitToWorkScreen({super.key});

  @override
  State<FitToWorkScreen> createState() => _FitToWorkScreenState();
}

class _FitToWorkScreenState extends State<FitToWorkScreen> {
  final _answers = <String, bool>{};
  final _noteController = TextEditingController();
  String? _validationError;

  @override
  void dispose() {
    _noteController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_answers.length != fitToWorkQuestions.length) {
      setState(() => _validationError = 'Semua pertanyaan wajib dijawab.');
      return;
    }
    setState(() => _validationError = null);

    final passed = _answers.values.every((value) => value);
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Simpan hasil Fit to Work?'),
        content: Text(
          passed
              ? 'Semua jawaban Anda "Ya". Hasil akan dicatat sebagai Lulus.'
              : 'Ada jawaban "Tidak". Hasil akan dicatat dan Anda belum dapat memulai perjalanan sampai pemeriksaan ulang lulus.',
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

    final error = await AppScope.of(context).submitFitToWork(
      Map<String, bool>.from(_answers),
      note: _noteController.text,
    );
    if (!mounted) return;
    if (error != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error), backgroundColor: AppColors.danger),
      );
      return;
    }

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          passed
              ? 'Fit to Work lulus. Anda siap melanjutkan pemeriksaan.'
              : 'Fit to Work tidak lulus. Pemeriksaan ulang dapat dilakukan setelah kondisi pulih.',
        ),
      ),
    );
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final latest = state.todayFit;

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Fit to Work',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(18, 6, 18, 28),
        children: [
          const Text(
            'Jawab sesuai kondisi Anda saat ini. Formulir ini untuk keselamatan berkendara, bukan diagnosis medis.',
            style: TextStyle(
              fontSize: 11.5,
              height: 1.5,
              color: AppColors.inkMuted,
            ),
          ),
          if (latest != null) ...[
            const SizedBox(height: 12),
            AppCard(
              color: latest.passed ? AppColors.brandSoft : AppColors.dangerSoft,
              borderColor: latest.passed
                  ? const Color(0xFFCDE9E1)
                  : const Color(0xFFF3D3CB),
              padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 10),
              child: Text(
                latest.passed
                    ? 'Pemeriksaan terakhir hari ini: Lulus.'
                    : 'Pemeriksaan terakhir hari ini: Tidak lulus. Isi ulang setelah kondisi pulih.',
                style: TextStyle(
                  fontSize: 10.5,
                  height: 1.4,
                  fontWeight: FontWeight.w600,
                  color: latest.passed ? AppColors.brandDeep : AppColors.danger,
                ),
              ),
            ),
          ],
          const SizedBox(height: 14),
          ...fitToWorkQuestions.map((question) {
            final index = fitToWorkQuestions.indexOf(question) + 1;
            final answer = _answers[question.key];
            return Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: AppCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          width: 23,
                          height: 23,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: AppColors.brandSoft,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            '$index',
                            style: const TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w700,
                              color: AppColors.brandDeep,
                            ),
                          ),
                        ),
                        const SizedBox(width: 9),
                        Expanded(
                          child: Text(
                            question.text,
                            style: const TextStyle(
                              fontSize: 12,
                              height: 1.45,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 11),
                    Row(
                      children: [
                        Expanded(
                          child: _ChoiceButton(
                            label: 'Ya',
                            selected: answer == true,
                            onTap: () => setState(() {
                              _answers[question.key] = true;
                              _validationError = null;
                            }),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _ChoiceButton(
                            label: 'Tidak',
                            selected: answer == false,
                            danger: true,
                            onTap: () => setState(() {
                              _answers[question.key] = false;
                              _validationError = null;
                            }),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            );
          }),
          if (_validationError != null) ...[
            const SizedBox(height: 2),
            Text(
              _validationError!,
              style: const TextStyle(
                fontSize: 11,
                color: AppColors.danger,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
          const SizedBox(height: 6),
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
                  maxLength: 500,
                  maxLines: 3,
                  decoration: const InputDecoration(
                    hintText:
                        'Tuliskan hal yang perlu diketahui admin bila ada',
                    counterText: '',
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          AppButton(
            label: 'Simpan Fit to Work',
            loading: state.busy,
            onPressed: _submit,
          ),
        ],
      ),
    );
  }
}

class _ChoiceButton extends StatelessWidget {
  const _ChoiceButton({
    required this.label,
    required this.selected,
    required this.onTap,
    this.danger = false,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;
  final bool danger;

  @override
  Widget build(BuildContext context) {
    final activeColor = danger ? AppColors.danger : AppColors.brandDeep;
    final activeBg = danger ? AppColors.dangerSoft : AppColors.brandSoft;
    return Material(
      color: selected ? activeBg : AppColors.surface,
      borderRadius: BorderRadius.circular(12),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          alignment: Alignment.center,
          padding: const EdgeInsets.symmetric(vertical: 11),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: selected ? activeColor : AppColors.lineStrong,
              width: selected ? 1.4 : 1,
            ),
          ),
          child: Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: selected ? activeColor : AppColors.inkSoft,
            ),
          ),
        ),
      ),
    );
  }
}
