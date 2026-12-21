import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../../core/theme/app_colors.dart';
import '../../core/widgets/app_button.dart';
import '../../core/widgets/app_card.dart';
import '../../core/widgets/status_pill.dart';
import '../../state/app_state.dart';
import 'fit_to_work_screen.dart';
import 'p2h_screen.dart';

class ReadinessScreen extends StatelessWidget {
  const ReadinessScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final session = state.session;
    if (session == null) return const SizedBox.shrink();

    final driver = session.driver;
    final vehicle = driver.vehicle;
    final readiness = state.readiness;
    final fit = state.todayFit;
    final p2h = state.todayP2h;

    final dateLabel = _dateLabel(readiness?.operationalDate);
    final missing = <String>[
      if (fit == null) 'Fit to Work belum diisi',
      if (fit != null && !fit.passed) 'Fit to Work tidak lulus',
      if (vehicle == null) 'Kendaraan belum diatur admin',
      if (vehicle != null && p2h == null) 'P2H kendaraan belum diisi',
      if (vehicle != null && p2h != null && p2h.blocked)
        'P2H kendaraan diblokir',
    ];

    return SafeArea(
      bottom: false,
      child: RefreshIndicator(
        color: AppColors.brandDeep,
        onRefresh: () => state.refresh(silent: true),
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(18, 18, 18, 28),
          children: [
            const Text(
              'Kesiapan hari ini',
              style: TextStyle(
                fontSize: 24,
                height: 1.15,
                fontWeight: FontWeight.w800,
                letterSpacing: -0.8,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              dateLabel,
              style: const TextStyle(fontSize: 11.5, color: AppColors.inkMuted),
            ),
            const SizedBox(height: 16),
            AppCard(
              color: state.isReadyForDuty
                  ? AppColors.brandSoft
                  : AppColors.warnSoft,
              borderColor: state.isReadyForDuty
                  ? const Color(0xFFCDE9E1)
                  : const Color(0xFFF2DFB4),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: AppColors.surface.withValues(alpha: 0.72),
                      borderRadius: BorderRadius.circular(13),
                    ),
                    child: Icon(
                      state.isReadyForDuty
                          ? Icons.verified_user_outlined
                          : Icons.pending_actions_outlined,
                      size: 21,
                      color: state.isReadyForDuty
                          ? AppColors.brandDeep
                          : AppColors.warnInk,
                    ),
                  ),
                  const SizedBox(width: 11),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          state.isReadyForDuty
                              ? 'Siap bertugas'
                              : 'Belum siap bertugas',
                          style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          state.isReadyForDuty
                              ? 'Pemeriksaan hari ini sudah lengkap. Hati-hati di jalan.'
                              : missing.isEmpty
                              ? 'Lengkapi pemeriksaan sebelum memulai job.'
                              : missing.join(' · '),
                          style: const TextStyle(
                            fontSize: 10.5,
                            height: 1.45,
                            color: AppColors.inkSoft,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            if (state.error != null) ...[
              const SizedBox(height: 10),
              AppCard(
                color: AppColors.dangerSoft,
                borderColor: const Color(0xFFF3D3CB),
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 10,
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
                        state.error!,
                        style: const TextStyle(
                          fontSize: 10.5,
                          height: 1.4,
                          color: AppColors.danger,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
            const SizedBox(height: 16),
            _ReadinessCard(
              icon: Icons.favorite_border_rounded,
              title: 'Fit to Work',
              subtitle: fit == null
                  ? 'Isi sebelum memulai tugas hari ini.'
                  : 'Diperiksa ${_timeLabel(fit.checkedAt)}',
              status: fit == null
                  ? const StatusPill(
                      label: 'Belum diisi',
                      color: AppColors.inkMuted,
                      background: AppColors.line,
                      icon: Icons.schedule_outlined,
                      compact: true,
                    )
                  : fit.passed
                  ? StatusPill.fit('Lulus', compact: true)
                  : StatusPill.fit('Tidak lulus', compact: true),
              details: fit != null && !fit.passed
                  ? 'Anda belum dapat memulai perjalanan. Periksa ulang setelah kondisi pulih.'
                  : null,
              actionLabel: fit == null ? 'Isi Fit to Work' : 'Periksa ulang',
              onPressed: () {
                Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => const FitToWorkScreen(),
                  ),
                );
              },
            ),
            const SizedBox(height: 12),
            _ReadinessCard(
              icon: Icons.directions_car_outlined,
              title: 'P2H kendaraan',
              subtitle: vehicle == null
                  ? 'Kendaraan belum diatur admin.'
                  : '${vehicle.plate} · ${vehicle.type}${vehicle.coldChain ? ' · Cold chain' : ''}',
              status: vehicle == null
                  ? const StatusPill(
                      label: 'Tanpa kendaraan',
                      color: AppColors.inkMuted,
                      background: AppColors.line,
                      icon: Icons.block_outlined,
                      compact: true,
                    )
                  : p2h == null
                  ? const StatusPill(
                      label: 'Belum diisi',
                      color: AppColors.inkMuted,
                      background: AppColors.line,
                      icon: Icons.schedule_outlined,
                      compact: true,
                    )
                  : p2h.blocked
                  ? StatusPill.fit('Tidak lulus', compact: true)
                  : p2h.hasFindings
                  ? const StatusPill(
                      label: 'Lulus · ada temuan',
                      color: AppColors.warnInk,
                      background: AppColors.warnSoft,
                      icon: Icons.build_circle_outlined,
                      compact: true,
                    )
                  : StatusPill.fit('Lulus', compact: true),
              details: p2h == null
                  ? null
                  : p2h.blocked
                  ? 'Item kritis gagal. Perbaiki kendaraan lalu isi pemeriksaan ulang.'
                  : '${p2h.odometerKm} km · ${_timeLabel(p2h.checkedAt)}',
              actionLabel: p2h == null ? 'Isi P2H' : 'Periksa ulang',
              onPressed: vehicle == null
                  ? null
                  : () {
                      Navigator.of(context).push(
                        MaterialPageRoute<void>(
                          builder: (_) => const P2HScreen(),
                        ),
                      );
                    },
            ),
            const SizedBox(height: 12),
            AppCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 34,
                        height: 34,
                        decoration: BoxDecoration(
                          color: AppColors.infoSoft,
                          borderRadius: BorderRadius.circular(11),
                        ),
                        child: const Icon(
                          Icons.device_thermostat_rounded,
                          size: 18,
                          color: AppColors.info,
                        ),
                      ),
                      const SizedBox(width: 10),
                      const Expanded(
                        child: Text(
                          'Suhu box',
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  const Text(
                    'Suhu awal dicatat dari detail job sebelum pickup. Suhu tiba dicatat sebelum konfirmasi drop-off.',
                    style: TextStyle(
                      fontSize: 10.5,
                      height: 1.5,
                      color: AppColors.inkMuted,
                    ),
                  ),
                  const SizedBox(height: 10),
                  if (readiness == null || readiness.thresholds.isEmpty)
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: AppColors.warnSoft,
                        borderRadius: BorderRadius.circular(11),
                      ),
                      child: const Text(
                        'Batas suhu belum diatur admin. Pencatatan suhu belum dapat dilakukan.',
                        style: TextStyle(
                          fontSize: 10.5,
                          height: 1.4,
                          color: AppColors.warnInk,
                        ),
                      ),
                    )
                  else
                    Wrap(
                      spacing: 7,
                      runSpacing: 7,
                      children: readiness.thresholds.map((threshold) {
                        return Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 9,
                            vertical: 6,
                          ),
                          decoration: BoxDecoration(
                            color: AppColors.canvas,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Text(
                            '${threshold.service}: ${_temp(threshold.minC)} – ${_temp(threshold.maxC)}',
                            style: const TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w600,
                              color: AppColors.inkSoft,
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _dateLabel(String? operationalDate) {
    final parsed = operationalDate == null
        ? null
        : DateTime.tryParse(operationalDate);
    return DateFormat(
      'EEEE, d MMMM yyyy',
      'id_ID',
    ).format(parsed ?? DateTime.now());
  }

  String _timeLabel(DateTime? date) {
    if (date == null) return '-';
    return DateFormat('HH.mm').format(date);
  }

  String _temp(double value) {
    final text = value == value.roundToDouble()
        ? value.toStringAsFixed(0)
        : value.toStringAsFixed(1);
    return '$text°C';
  }
}

class _ReadinessCard extends StatelessWidget {
  const _ReadinessCard({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.status,
    required this.actionLabel,
    required this.onPressed,
    this.details,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final Widget status;
  final String actionLabel;
  final VoidCallback? onPressed;
  final String? details;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 34,
                height: 34,
                decoration: BoxDecoration(
                  color: AppColors.brandSoft,
                  borderRadius: BorderRadius.circular(11),
                ),
                child: Icon(icon, size: 18, color: AppColors.brandDeep),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  title,
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              status,
            ],
          ),
          const SizedBox(height: 9),
          Text(
            subtitle,
            style: const TextStyle(
              fontSize: 11,
              height: 1.4,
              color: AppColors.inkMuted,
            ),
          ),
          if (details != null) ...[
            const SizedBox(height: 5),
            Text(
              details!,
              style: const TextStyle(
                fontSize: 10.5,
                height: 1.45,
                color: AppColors.inkSoft,
              ),
            ),
          ],
          const SizedBox(height: 12),
          AppButton(
            label: actionLabel,
            variant: AppButtonVariant.secondary,
            onPressed: onPressed,
          ),
        ],
      ),
    );
  }
}
