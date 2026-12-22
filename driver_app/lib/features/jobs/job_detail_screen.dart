import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/app_colors.dart';
import '../../core/widgets/app_action_sheet.dart';
import '../../core/widgets/app_button.dart';
import '../../core/widgets/app_card.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/section_title.dart';
import '../../core/widgets/status_pill.dart';
import '../../data/models/driver_job.dart';
import '../../state/app_state.dart';
import 'cash_receipt_screen.dart';
import 'dropoff_form_screen.dart';
import 'pickup_form_screen.dart';
import 'temperature_form_screen.dart';

String _formatTemp(double value) => value == value.roundToDouble()
    ? value.toStringAsFixed(0)
    : value.toStringAsFixed(1);

class JobDetailScreen extends StatelessWidget {
  const JobDetailScreen({super.key, required this.orderCode});

  final String orderCode;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final job = state.jobs.where((item) => item.code == orderCode).firstOrNull;

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          tooltip: 'Kembali',
          onPressed: () => Navigator.of(context).pop(),
          icon: const Icon(Icons.arrow_back_rounded),
        ),
        title: const Text(
          'Detail job',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
        ),
        actions: [
          IconButton(
            tooltip: 'Muat ulang',
            onPressed: state.refreshing
                ? null
                : () => state.refresh(silent: true),
            icon: const Icon(Icons.refresh_rounded),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: job == null
          ? EmptyState(
              icon: Icons.search_off_rounded,
              title: 'Job tidak ditemukan',
              description:
                  'Job mungkin sudah dipindahkan atau akun Anda tidak lagi ditugaskan.',
              action: AppButton(
                label: 'Kembali ke daftar',
                expand: false,
                variant: AppButtonVariant.secondary,
                onPressed: () => Navigator.of(context).pop(),
              ),
            )
          : ListView(
              padding: const EdgeInsets.fromLTRB(18, 4, 18, 130),
              children: [
                _JobHeader(job: job),
                const SizedBox(height: 12),
                _RouteCard(job: job),
                const SizedBox(height: 12),
                _JobInfo(job: job),
                if (job.notes != null && job.notes!.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  AppCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const SectionTitle(
                          title: 'Catatan order',
                          subtitle: 'Informasi tambahan dari admin',
                        ),
                        const SizedBox(height: 10),
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: const Color(0xFFF8FBFA),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Text(
                            job.notes!,
                            style: const TextStyle(
                              fontSize: 11.5,
                              height: 1.5,
                              color: AppColors.inkSoft,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
                const SizedBox(height: 12),
                _FieldEvidenceCard(job: job, state: state),
                const SizedBox(height: 12),
                _PaymentCard(job: job, state: state),
                if (state.error != null) ...[
                  const SizedBox(height: 12),
                  _InlineError(message: state.error!),
                ],
              ],
            ),
      bottomNavigationBar: job == null
          ? null
          : _ActionBar(job: job, state: state),
    );
  }
}

class _JobHeader extends StatelessWidget {
  const _JobHeader({required this.job});

  final DriverJob job;

  @override
  Widget build(BuildContext context) {
    final threshold = AppScope.of(context).thresholdFor(job.service);
    final thresholdMessage = threshold == null
        ? 'Batas suhu ${job.serviceLabel} belum diatur admin. Hubungi admin sebelum bertugas.'
        : 'Suhu ${job.serviceLabel} '
              '${_formatTemp(threshold.minC)} s.d. ${_formatTemp(threshold.maxC)}°C. '
              'Jaga box tetap tertutup.';
    return AppCard(
      padding: const EdgeInsets.all(17),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              StatusPill.job(job.status),
              const Spacer(),
              Text(
                job.code,
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  color: AppColors.inkMuted,
                  letterSpacing: 0.2,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Text(
            job.customerName,
            style: const TextStyle(
              fontSize: 21,
              height: 1.15,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.6,
            ),
          ),
          const SizedBox(height: 5),
          Text(
            '${job.serviceLabel} · ${job.weightLabel} · ${job.pickupWindow}',
            style: const TextStyle(fontSize: 11.5, color: AppColors.inkMuted),
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(11),
            decoration: BoxDecoration(
              color: job.service == 'Frozen'
                  ? AppColors.infoSoft
                  : AppColors.brandSoft,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Row(
              children: [
                Icon(
                  job.service == 'Frozen'
                      ? Icons.ac_unit_rounded
                      : Icons.thermostat_rounded,
                  size: 18,
                  color: job.service == 'Frozen'
                      ? AppColors.info
                      : AppColors.brandDeep,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    thresholdMessage,
                    style: TextStyle(
                      fontSize: 10.5,
                      height: 1.4,
                      color: job.service == 'Frozen'
                          ? AppColors.info
                          : AppColors.brandDeep,
                    ),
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

class _RouteCard extends StatelessWidget {
  const _RouteCard({required this.job});

  final DriverJob job;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      child: Column(
        children: [
          _RouteStop(
            color: AppColors.info,
            icon: Icons.storefront_outlined,
            label: 'PICKUP',
            title: job.customerName,
            address: job.pickupAddress,
            actions: [
              _ContactChip(
                icon: Icons.phone_outlined,
                label: 'Telepon',
                onTap: () => _launch('tel:${job.customerPhone}'),
              ),
              _ContactChip(
                icon: Icons.map_outlined,
                label: 'Peta',
                onTap: () => _launch(_mapsUrl(job.pickupAddress)),
              ),
            ],
          ),
          Padding(
            padding: const EdgeInsets.only(left: 15),
            child: Row(
              children: [
                Container(width: 1, height: 24, color: AppColors.lineStrong),
                const Spacer(),
              ],
            ),
          ),
          _RouteStop(
            color: AppColors.brandDeep,
            icon: Icons.location_on_outlined,
            label: 'DROP-OFF',
            title: job.recipientName,
            address: '${job.recipientZone} · ${job.recipientAddress}',
            actions: [
              _ContactChip(
                icon: Icons.map_outlined,
                label: 'Peta',
                onTap: () => _launch(_mapsUrl(job.recipientAddress)),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Future<void> _launch(String url) async {
    final uri = Uri.tryParse(url);
    if (uri == null) return;
    try {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } catch (_) {
      // Perangkat tanpa aplikasi pendukung tetap dapat melanjutkan job.
    }
  }

  String _mapsUrl(String address) {
    return 'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent(address)}';
  }
}

class _RouteStop extends StatelessWidget {
  const _RouteStop({
    required this.color,
    required this.icon,
    required this.label,
    required this.title,
    required this.address,
    required this.actions,
  });

  final Color color;
  final IconData icon;
  final String label;
  final String title;
  final String address;
  final List<Widget> actions;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 31,
          height: 31,
          decoration: BoxDecoration(
            color: color.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Icon(icon, size: 16, color: color),
        ),
        const SizedBox(width: 11),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: TextStyle(
                  fontSize: 9,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.1,
                  color: color,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                title,
                style: const TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                address,
                style: const TextStyle(
                  fontSize: 10.5,
                  height: 1.45,
                  color: AppColors.inkMuted,
                ),
              ),
              const SizedBox(height: 8),
              Wrap(spacing: 6, runSpacing: 6, children: actions),
            ],
          ),
        ),
      ],
    );
  }
}

class _ContactChip extends StatelessWidget {
  const _ContactChip({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(99),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(99),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(99),
            border: Border.all(color: AppColors.lineStrong),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 11, color: AppColors.inkMuted),
              const SizedBox(width: 4),
              Text(
                label,
                style: const TextStyle(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w600,
                  color: AppColors.inkSoft,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _JobInfo extends StatelessWidget {
  const _JobInfo({required this.job});

  final DriverJob job;

  @override
  Widget build(BuildContext context) {
    final currency = NumberFormat.currency(
      locale: 'id_ID',
      symbol: 'Rp ',
      decimalDigits: 0,
    );

    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SectionTitle(title: 'Ringkasan order'),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: _InfoTile(
                  icon: Icons.straighten_rounded,
                  label: 'Berat',
                  value: job.weightLabel,
                ),
              ),
              Expanded(
                child: _InfoTile(
                  icon: Icons.payments_outlined,
                  label: 'Tarif',
                  value: currency.format(job.fare),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: _InfoTile(
                  icon: Icons.schedule_rounded,
                  label: 'Jadwal pickup',
                  value: job.pickupWindow,
                ),
              ),
              Expanded(
                child: _InfoTile(
                  icon: Icons.route_outlined,
                  label: 'Jarak',
                  value: '${job.distanceKm.toStringAsFixed(1)} km',
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _InfoTile extends StatelessWidget {
  const _InfoTile({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 30,
          height: 30,
          decoration: BoxDecoration(
            color: const Color(0xFFF8FBFA),
            borderRadius: BorderRadius.circular(9),
          ),
          child: Icon(icon, size: 15, color: AppColors.inkMuted),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: const TextStyle(fontSize: 9, color: AppColors.inkMuted),
              ),
              Text(
                value,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _FieldEvidenceCard extends StatelessWidget {
  const _FieldEvidenceCard({required this.job, required this.state});

  final DriverJob job;
  final AppState state;

  @override
  Widget build(BuildContext context) {
    final initial = state.readingFor(job.code, 'awal');
    final arrival = state.readingFor(job.code, 'tiba');
    final pickupProof = state.proofFor(job.code, 'pickup');
    final dropoffProof = state.proofFor(job.code, 'dropoff');

    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SectionTitle(
            title: 'Pemeriksaan & bukti',
            subtitle: 'Tersimpan di server dan dapat ditinjau admin',
          ),
          const SizedBox(height: 10),
          if (!state.isReadyForDuty && job.isActive) ...[
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: AppColors.warnSoft,
                borderRadius: BorderRadius.circular(11),
              ),
              child: const Text(
                'Kesiapan belum lengkap. Buka tab Cek untuk Fit to Work dan P2H kendaraan.',
                style: TextStyle(
                  fontSize: 10.5,
                  height: 1.4,
                  color: AppColors.warnInk,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            const SizedBox(height: 10),
          ],
          _EvidenceRow(
            label: 'Suhu awal',
            value: initial == null
                ? 'Belum dicatat'
                : '${_temp(initial.tempC)}°C · ${initial.isDeviation ? 'Menyimpang (${initial.decision ?? 'menunggu admin'})' : 'Sesuai'}',
            ok: initial?.allowed == true,
            warning: initial == null || initial.isDeviation,
          ),
          _EvidenceRow(
            label: 'Bukti pickup',
            value: pickupProof == null
                ? 'Belum ada'
                : 'Berat aktual ${_kg(pickupProof.actualWeightKg ?? 0)} · foto tersimpan',
            ok: pickupProof != null,
            warning: pickupProof == null && job.status == 'Pickup',
          ),
          _EvidenceRow(
            label: 'Suhu tiba',
            value: arrival == null
                ? 'Belum dicatat'
                : '${_temp(arrival.tempC)}°C · ${arrival.isDeviation ? 'Menyimpang (${arrival.decision ?? 'menunggu admin'})' : 'Sesuai'}',
            ok: arrival?.allowed == true,
            warning: arrival == null || arrival.isDeviation,
          ),
          _EvidenceRow(
            label: 'Bukti drop-off',
            value: dropoffProof == null
                ? 'Belum ada'
                : 'Diterima ${dropoffProof.recipientName ?? '-'} · foto tersimpan',
            ok: dropoffProof != null,
            warning: dropoffProof == null && job.status == 'Pengantaran',
          ),
        ],
      ),
    );
  }

  String _temp(double value) => value == value.roundToDouble()
      ? value.toStringAsFixed(0)
      : value.toStringAsFixed(1);

  String _kg(double value) =>
      '${value.toStringAsFixed(value % 1 == 0 ? 0 : 2)} kg';
}

class _EvidenceRow extends StatelessWidget {
  const _EvidenceRow({
    required this.label,
    required this.value,
    required this.ok,
    required this.warning,
  });

  final String label;
  final String value;
  final bool ok;
  final bool warning;

  @override
  Widget build(BuildContext context) {
    final color = ok
        ? AppColors.brandDeep
        : warning
        ? AppColors.warnInk
        : AppColors.inkMuted;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            ok
                ? Icons.check_circle_rounded
                : warning
                ? Icons.schedule_rounded
                : Icons.radio_button_unchecked_rounded,
            size: 15,
            color: color,
          ),
          const SizedBox(width: 7),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: const TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w600,
                    color: AppColors.inkSoft,
                  ),
                ),
                Text(
                  value,
                  style: const TextStyle(
                    fontSize: 10,
                    height: 1.4,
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

class _PaymentCard extends StatelessWidget {
  const _PaymentCard({required this.job, required this.state});

  final DriverJob job;
  final AppState state;

  @override
  Widget build(BuildContext context) {
    final statusColor = switch (job.paymentStatus) {
      'Lunas' => AppColors.brandDeep,
      'Belum disetor' => AppColors.warnInk,
      _ => AppColors.danger,
    };
    final receipt = state.receiptFor(job.code);
    final eligibleForReceipt = _canRecordReceipt(job);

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
                  color: AppColors.warnSoft,
                  borderRadius: BorderRadius.circular(11),
                ),
                child: const Icon(
                  Icons.account_balance_wallet_outlined,
                  size: 18,
                  color: AppColors.warnInk,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Pembayaran ${job.method}',
                      style: const TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    Text(
                      job.method == 'COD'
                          ? 'Titik penagihan: ${job.codCollectionPoint}. Finance memverifikasi setoran.'
                          : 'Tidak perlu menagih di lokasi.',
                      style: const TextStyle(
                        fontSize: 9.5,
                        height: 1.4,
                        color: AppColors.inkMuted,
                      ),
                    ),
                  ],
                ),
              ),
              Text(
                job.paymentStatus,
                style: TextStyle(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w600,
                  color: statusColor,
                ),
              ),
            ],
          ),
          if (receipt != null) ...[
            const SizedBox(height: 10),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: AppColors.canvas,
                borderRadius: BorderRadius.circular(11),
              ),
              child: Text(
                'Uang diterima tercatat Rp ${NumberFormat.decimalPattern('id_ID').format(receipt.amount)}'
                '${receipt.amount != job.fare ? ' · selisih Rp ${NumberFormat.decimalPattern('id_ID').format((receipt.amount - job.fare).abs())}' : ''}'
                ' · ${receipt.reconciled ? 'sudah diverifikasi Finance' : 'menunggu verifikasi Finance'}.',
                style: const TextStyle(
                  fontSize: 10,
                  height: 1.4,
                  color: AppColors.inkSoft,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ] else if (eligibleForReceipt) ...[
            const SizedBox(height: 11),
            AppButton(
              label: 'Catat uang diterima',
              variant: AppButtonVariant.secondary,
              icon: Icons.payments_outlined,
              onPressed: () {
                Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => CashReceiptScreen(job: job),
                  ),
                );
              },
            ),
          ],
        ],
      ),
    );
  }

  bool _canRecordReceipt(DriverJob job) {
    if (!job.isCod) return false;
    if (job.codCollectionPoint == 'Pickup') {
      return job.status == 'Pickup' ||
          job.status == 'Pengantaran' ||
          job.status == 'Selesai';
    }
    return job.status == 'Pengantaran' || job.status == 'Selesai';
  }
}

class _ActionPlan {
  const _ActionPlan({required this.label, this.onPressed, this.helper});

  final String label;
  final VoidCallback? onPressed;
  final String? helper;

  bool get enabled => onPressed != null;
}

class _ActionBar extends StatelessWidget {
  const _ActionBar({required this.job, required this.state});

  final DriverJob job;
  final AppState state;

  _ActionPlan? _plan(BuildContext context) {
    if (job.status == 'Pickup') {
      if (!state.isReadyForDuty) {
        return const _ActionPlan(
          label: 'Lengkapi kesiapan',
          helper: 'Selesaikan Fit to Work dan P2H kendaraan di tab Cek.',
        );
      }
      final initial = state.readingFor(job.code, 'awal');
      if (initial == null) {
        return _ActionPlan(
          label: 'Catat suhu awal',
          onPressed: () =>
              _open(context, TemperatureFormScreen(job: job, stage: 'awal')),
        );
      }
      if (initial.blockedByDeviation) {
        return const _ActionPlan(
          label: 'Menunggu keputusan admin',
          helper:
              'Suhu awal menyimpang. Admin perlu memutuskan lanjut atau tolak.',
        );
      }
      if (initial.rejected) {
        return const _ActionPlan(
          label: 'Suhu awal ditolak admin',
          helper: 'Barang tidak dapat diangkut. Laporkan kendala ke admin.',
        );
      }
      if (job.isCod &&
          job.codCollectionPoint == 'Pickup' &&
          state.receiptFor(job.code) == null) {
        return _ActionPlan(
          label: 'Catat uang diterima',
          helper:
              'Catat uang COD yang diterima sebelum konfirmasi pickup.',
          onPressed: () => _open(context, CashReceiptScreen(job: job)),
        );
      }
      return _ActionPlan(
        label: 'Konfirmasi pickup',
        onPressed: () => _open(context, PickupFormScreen(job: job)),
      );
    }

    if (job.status == 'Pengantaran') {
      if (state.proofFor(job.code, 'pickup') == null) {
        return const _ActionPlan(
          label: 'Bukti pickup belum ada',
          helper: 'Muat ulang halaman atau hubungi admin.',
        );
      }
      final arrival = state.readingFor(job.code, 'tiba');
      if (arrival == null) {
        return _ActionPlan(
          label: 'Catat suhu tiba',
          onPressed: () =>
              _open(context, TemperatureFormScreen(job: job, stage: 'tiba')),
        );
      }
      if (arrival.blockedByDeviation) {
        return const _ActionPlan(
          label: 'Menunggu keputusan admin',
          helper:
              'Suhu tiba menyimpang. Admin perlu memutuskan lanjut atau tolak.',
        );
      }
      if (arrival.rejected) {
        return const _ActionPlan(
          label: 'Suhu tiba ditolak admin',
          helper: 'Laporkan kendala bila barang tidak dapat diterima.',
        );
      }
      if (job.isCod && state.receiptFor(job.code) == null) {
        return _ActionPlan(
          label: 'Catat uang diterima',
          helper:
              'Catat uang COD yang diterima sebelum konfirmasi drop-off.',
          onPressed: () => _open(context, CashReceiptScreen(job: job)),
        );
      }
      return _ActionPlan(
        label: 'Konfirmasi drop-off',
        onPressed: () => _open(context, DropoffFormScreen(job: job)),
      );
    }

    return null;
  }

  void _open(BuildContext context, Widget screen) {
    Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => screen));
  }

  @override
  Widget build(BuildContext context) {
    final plan = _plan(context);
    if (plan == null && !job.hasIssue) return const SizedBox.shrink();

    return SafeArea(
      top: false,
      child: Container(
        padding: const EdgeInsets.fromLTRB(18, 11, 18, 12),
        decoration: const BoxDecoration(
          color: AppColors.surface,
          border: Border(top: BorderSide(color: AppColors.line)),
          boxShadow: [
            BoxShadow(
              color: Color(0x0F102A25),
              blurRadius: 24,
              offset: Offset(0, -8),
            ),
          ],
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (job.hasIssue)
              const Padding(
                padding: EdgeInsets.only(bottom: 8),
                child: Text(
                  'Admin akan meninjau kendala sebelum job dapat dilanjutkan.',
                  style: TextStyle(fontSize: 9.5, color: AppColors.danger),
                ),
              )
            else if (plan?.helper != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Text(
                  plan!.helper!,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 9.5,
                    height: 1.4,
                    color: AppColors.warnInk,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            if (plan != null)
              Row(
                children: [
                  Expanded(
                    child: AppButton(
                      label: plan.label,
                      icon: plan.enabled ? Icons.arrow_forward_rounded : null,
                      loading: state.busy && plan.enabled,
                      onPressed: state.busy ? null : plan.onPressed,
                    ),
                  ),
                  if (job.canReportIssue) ...[
                    const SizedBox(width: 8),
                    SizedBox(
                      width: 106,
                      child: AppButton(
                        label: 'Kendala',
                        icon: Icons.report_gmailerrorred_rounded,
                        variant: AppButtonVariant.secondary,
                        onPressed: state.busy
                            ? null
                            : () => _reportIssue(context),
                      ),
                    ),
                  ],
                ],
              ),
          ],
        ),
      ),
    );
  }

  Future<void> _reportIssue(BuildContext context) async {
    final result = await showAppActionSheet(
      context,
      title: 'Laporkan kendala',
      description:
          'Jelaskan kendala yang terjadi. Admin akan meninjau dan menghubungi Anda.',
      confirmLabel: 'Kirim laporan',
      danger: true,
      noteHint: 'Contoh: alamat tidak ditemukan, penerima tidak ada...',
    );

    if (result == null || !result.confirmed) return;
    if (!context.mounted) return;

    final error = await state.performAction(
      orderCode: job.code,
      action: 'report_issue',
      note: result.note,
    );

    if (!context.mounted) return;
    if (error != null) {
      _showError(context, error);
      return;
    }

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Laporan kendala terkirim ke admin.')),
    );
  }

  void _showError(BuildContext context, String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), backgroundColor: AppColors.danger),
    );
  }
}

class _InlineError extends StatelessWidget {
  const _InlineError({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.dangerSoft,
        borderRadius: BorderRadius.circular(13),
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
        ],
      ),
    );
  }
}
