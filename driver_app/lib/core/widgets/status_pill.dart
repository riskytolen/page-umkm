import 'package:flutter/material.dart';

import '../theme/app_colors.dart';

class StatusPill extends StatelessWidget {
  const StatusPill({
    super.key,
    required this.label,
    required this.color,
    required this.background,
    this.icon,
    this.compact = false,
  });

  final String label;
  final Color color;
  final Color background;
  final IconData? icon;
  final bool compact;

  factory StatusPill.job(String status, {bool compact = false}) {
    final style = switch (status) {
      'Pickup' => (
        AppColors.info,
        AppColors.infoSoft,
        Icons.inventory_2_outlined,
        'Siap dijemput',
      ),
      'Pengantaran' => (
        AppColors.warnInk,
        AppColors.warnSoft,
        Icons.local_shipping_outlined,
        'Dalam pengantaran',
      ),
      'Selesai' => (
        AppColors.brandDeep,
        AppColors.brandSoft,
        Icons.check_circle_outline,
        'Selesai',
      ),
      'Bermasalah' => (
        AppColors.danger,
        AppColors.dangerSoft,
        Icons.error_outline,
        'Bermasalah',
      ),
      'Dibatalkan' => (
        AppColors.inkMuted,
        AppColors.line,
        Icons.block_outlined,
        'Dibatalkan',
      ),
      _ => (
        AppColors.inkMuted,
        AppColors.line,
        Icons.schedule_outlined,
        status,
      ),
    };

    return StatusPill(
      label: style.$4,
      color: style.$1,
      background: style.$2,
      icon: style.$3,
      compact: compact,
    );
  }

  factory StatusPill.fit(String fit, {bool compact = false}) {
    final ok = fit == 'Lulus';
    return StatusPill(
      label: fit,
      color: ok ? AppColors.brandDeep : AppColors.warnInk,
      background: ok ? AppColors.brandSoft : AppColors.warnSoft,
      icon: ok ? Icons.verified_outlined : Icons.pending_outlined,
      compact: compact,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: compact ? 8 : 10,
        vertical: compact ? 4 : 6,
      ),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: compact ? 11 : 13, color: color),
            const SizedBox(width: 5),
          ],
          Text(
            label,
            style: TextStyle(
              fontSize: compact ? 9.5 : 10.5,
              fontWeight: FontWeight.w600,
              color: color,
            ),
          ),
        ],
      ),
    );
  }
}
