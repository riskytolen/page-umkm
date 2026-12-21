import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../../core/theme/app_colors.dart';
import '../../core/widgets/app_card.dart';
import '../../core/widgets/avatar_initials.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/section_title.dart';
import '../../data/models/driver_job.dart';
import '../../state/app_state.dart';
import 'job_card.dart';
import 'job_detail_screen.dart';

enum JobFilter { active, done, all }

class JobsScreen extends StatefulWidget {
  const JobsScreen({super.key});

  @override
  State<JobsScreen> createState() => _JobsScreenState();
}

class _JobsScreenState extends State<JobsScreen> {
  JobFilter _filter = JobFilter.active;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final session = state.session;
    if (session == null) return const SizedBox.shrink();

    final driver = session.driver;
    final firstName = driver.name.split(' ').first;
    final filtered = switch (_filter) {
      JobFilter.active => state.jobs.where((job) => job.isActive).toList(),
      JobFilter.done => state.jobs.where((job) => !job.isActive).toList(),
      JobFilter.all => state.jobs,
    };

    final today = DateFormat(
      'EEEE, d MMMM yyyy',
      'id_ID',
    ).format(DateTime.now());

    return SafeArea(
      bottom: false,
      child: RefreshIndicator(
        color: AppColors.brandDeep,
        onRefresh: () => state.refresh(silent: true),
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(18, 18, 18, 28),
          children: [
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Halo, $firstName',
                        style: const TextStyle(
                          fontSize: 24,
                          height: 1.15,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.8,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        today,
                        style: const TextStyle(
                          fontSize: 11.5,
                          color: AppColors.inkMuted,
                        ),
                      ),
                    ],
                  ),
                ),
                AvatarInitials(name: driver.name, size: 46),
              ],
            ),
            const SizedBox(height: 18),
            Row(
              children: [
                Expanded(
                  child: _StatTile(
                    icon: Icons.route_outlined,
                    color: AppColors.info,
                    background: AppColors.infoSoft,
                    value: '${state.activeJobs.length}',
                    label: 'Job aktif',
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _StatTile(
                    icon: Icons.check_circle_outline_rounded,
                    color: AppColors.brandDeep,
                    background: AppColors.brandSoft,
                    value: '${driver.completedToday}',
                    label: 'Selesai hari ini',
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            AppCard(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              child: Row(
                children: [
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(
                      color: state.isReadyForDuty
                          ? AppColors.brandSoft
                          : AppColors.warnSoft,
                      borderRadius: BorderRadius.circular(11),
                    ),
                    child: Icon(
                      state.isReadyForDuty
                          ? Icons.verified_user_outlined
                          : Icons.pending_actions_outlined,
                      size: 18,
                      color: state.isReadyForDuty
                          ? AppColors.brandDeep
                          : AppColors.warnInk,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          state.isReadyForDuty
                              ? 'Siap bertugas'
                              : 'Lengkapi kesiapan hari ini',
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          state.isReadyForDuty
                              ? driver.vehicle == null
                                    ? 'Kendaraan belum diatur admin'
                                    : '${driver.vehicle!.plate} · ${driver.vehicle!.type}'
                              : driver.vehicle == null
                              ? 'Kendaraan belum diatur admin'
                              : 'Buka tab Cek untuk Fit to Work & P2H',
                          style: const TextStyle(
                            fontSize: 10,
                            color: AppColors.inkMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (state.refreshing)
                    const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(
                        strokeWidth: 1.8,
                        color: AppColors.brandDeep,
                      ),
                    )
                  else
                    IconButton(
                      tooltip: 'Muat ulang',
                      onPressed: () => state.refresh(silent: true),
                      icon: const Icon(
                        Icons.refresh_rounded,
                        size: 19,
                        color: AppColors.inkMuted,
                      ),
                    ),
                ],
              ),
            ),
            if (state.error != null) ...[
              const SizedBox(height: 10),
              _ErrorCard(
                message: state.error!,
                onRetry: () => state.refresh(silent: true),
              ),
            ],
            const SizedBox(height: 20),
            SectionTitle(
              title: 'Daftar job',
              subtitle: '${filtered.length} job pada filter ini',
              trailing: Text(
                state.lastSync == null
                    ? ''
                    : 'Sync ${DateFormat('HH.mm').format(state.lastSync!)}',
                style: const TextStyle(
                  fontSize: 9.5,
                  color: AppColors.inkMuted,
                ),
              ),
            ),
            const SizedBox(height: 10),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  _FilterChip(
                    label: 'Aktif',
                    count: state.activeJobs.length,
                    selected: _filter == JobFilter.active,
                    onTap: () => setState(() => _filter = JobFilter.active),
                  ),
                  const SizedBox(width: 7),
                  _FilterChip(
                    label: 'Selesai',
                    count: state.historyJobs.length,
                    selected: _filter == JobFilter.done,
                    onTap: () => setState(() => _filter = JobFilter.done),
                  ),
                  const SizedBox(width: 7),
                  _FilterChip(
                    label: 'Semua',
                    count: state.jobs.length,
                    selected: _filter == JobFilter.all,
                    onTap: () => setState(() => _filter = JobFilter.all),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            if (filtered.isEmpty)
              EmptyState(
                icon: _filter == JobFilter.active
                    ? Icons.inbox_outlined
                    : Icons.history_rounded,
                title: _filter == JobFilter.active
                    ? 'Belum ada job aktif'
                    : 'Belum ada riwayat job',
                description: _filter == JobFilter.active
                    ? 'Job baru akan muncul setelah admin menugaskan order ke akun Anda.'
                    : 'Order yang sudah selesai atau bermasalah akan muncul di sini.',
              )
            else
              ...filtered.map(
                (job) => Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: JobCard(job: job, onTap: () => _openJob(context, job)),
                ),
              ),
          ],
        ),
      ),
    );
  }

  void _openJob(BuildContext context, DriverJob job) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => JobDetailScreen(orderCode: job.code),
      ),
    );
  }
}

class _StatTile extends StatelessWidget {
  const _StatTile({
    required this.icon,
    required this.color,
    required this.background,
    required this.value,
    required this.label,
  });

  final IconData icon;
  final Color color;
  final Color background;
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      padding: const EdgeInsets.all(14),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: background,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: color, size: 20),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  value,
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.5,
                  ),
                ),
                Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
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
    );
  }
}

class _FilterChip extends StatelessWidget {
  const _FilterChip({
    required this.label,
    required this.count,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final int count;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? AppColors.forest : AppColors.surface,
      borderRadius: BorderRadius.circular(99),
      child: InkWell(
        borderRadius: BorderRadius.circular(99),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(99),
            border: Border.all(
              color: selected ? AppColors.forest : AppColors.lineStrong,
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                label,
                style: TextStyle(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w600,
                  color: selected ? Colors.white : AppColors.inkSoft,
                ),
              ),
              const SizedBox(width: 5),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                decoration: BoxDecoration(
                  color: selected
                      ? Colors.white.withValues(alpha: 0.18)
                      : AppColors.line,
                  borderRadius: BorderRadius.circular(99),
                ),
                child: Text(
                  '$count',
                  style: TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w600,
                    color: selected ? Colors.white : AppColors.inkMuted,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ErrorCard extends StatelessWidget {
  const _ErrorCard({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.dangerSoft,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFF3D3CB)),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.error_outline_rounded,
            size: 17,
            color: AppColors.danger,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              message,
              style: const TextStyle(
                fontSize: 10.5,
                height: 1.4,
                color: AppColors.danger,
              ),
            ),
          ),
          TextButton(
            onPressed: onRetry,
            style: TextButton.styleFrom(
              foregroundColor: AppColors.danger,
              padding: const EdgeInsets.symmetric(horizontal: 8),
              minimumSize: const Size(0, 30),
            ),
            child: const Text('Coba', style: TextStyle(fontSize: 10)),
          ),
        ],
      ),
    );
  }
}
