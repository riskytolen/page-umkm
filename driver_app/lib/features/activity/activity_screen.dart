import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../../core/theme/app_colors.dart';
import '../../core/widgets/app_card.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/status_pill.dart';
import '../../state/app_state.dart';
import '../jobs/job_detail_screen.dart';

class ActivityScreen extends StatelessWidget {
  const ActivityScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final history = state.historyJobs;
    final completed = history.where((job) => job.isCompleted).length;
    final issues = history.where((job) => job.hasIssue).length;
    final currency = NumberFormat.currency(
      locale: 'id_ID',
      symbol: 'Rp ',
      decimalDigits: 0,
    );

    return SafeArea(
      bottom: false,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(18, 18, 18, 28),
        children: [
          const Text(
            'Aktivitas',
            style: TextStyle(
              fontSize: 24,
              height: 1.15,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.8,
            ),
          ),
          const SizedBox(height: 4),
          const Text(
            'Riwayat penugasan dan laporan kendala Anda.',
            style: TextStyle(fontSize: 11.5, color: AppColors.inkMuted),
          ),
          const SizedBox(height: 18),
          Row(
            children: [
              Expanded(
                child: AppCard(
                  padding: const EdgeInsets.all(14),
                  child: _Summary(
                    value: '$completed',
                    label: 'Selesai',
                    color: AppColors.brandDeep,
                    background: AppColors.brandSoft,
                    icon: Icons.check_circle_outline_rounded,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: AppCard(
                  padding: const EdgeInsets.all(14),
                  child: _Summary(
                    value: '$issues',
                    label: 'Bermasalah',
                    color: AppColors.danger,
                    background: AppColors.dangerSoft,
                    icon: Icons.error_outline_rounded,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),
          const Text(
            'Riwayat job',
            style: TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w700,
              letterSpacing: -0.2,
            ),
          ),
          const SizedBox(height: 10),
          if (history.isEmpty)
            const EmptyState(
              icon: Icons.history_rounded,
              title: 'Belum ada aktivitas',
              description:
                  'Job yang sudah selesai atau dilaporkan akan tampil di sini.',
            )
          else
            ...history.map(
              (job) => Padding(
                padding: const EdgeInsets.only(bottom: 9),
                child: AppCard(
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => JobDetailScreen(orderCode: job.code),
                    ),
                  ),
                  padding: const EdgeInsets.all(14),
                  child: Row(
                    children: [
                      Container(
                        width: 38,
                        height: 38,
                        decoration: BoxDecoration(
                          color: job.isCompleted
                              ? AppColors.brandSoft
                              : AppColors.dangerSoft,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Icon(
                          job.isCompleted
                              ? Icons.check_rounded
                              : Icons.error_outline_rounded,
                          size: 19,
                          color: job.isCompleted
                              ? AppColors.brandDeep
                              : AppColors.danger,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    job.customerName,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ),
                                StatusPill.job(job.status, compact: true),
                              ],
                            ),
                            const SizedBox(height: 3),
                            Text(
                              '${job.code} · ${job.recipientZone}',
                              style: const TextStyle(
                                fontSize: 9.5,
                                color: AppColors.inkMuted,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              '${DateFormat('d MMM yyyy, HH.mm', 'id_ID').format(job.createdAt)} · ${currency.format(job.fare)}',
                              style: const TextStyle(
                                fontSize: 9.5,
                                color: AppColors.inkMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _Summary extends StatelessWidget {
  const _Summary({
    required this.value,
    required this.label,
    required this.color,
    required this.background,
    required this.icon,
  });

  final String value;
  final String label;
  final Color color;
  final Color background;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 36,
          height: 36,
          decoration: BoxDecoration(
            color: background,
            borderRadius: BorderRadius.circular(11),
          ),
          child: Icon(icon, size: 18, color: color),
        ),
        const SizedBox(width: 9),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              value,
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w800,
              ),
            ),
            Text(
              label,
              style: const TextStyle(
                fontSize: 9.5,
                color: AppColors.inkMuted,
              ),
            ),
          ],
        ),
      ],
    );
  }
}
