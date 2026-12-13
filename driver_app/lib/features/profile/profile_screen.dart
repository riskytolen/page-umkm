import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import '../../core/widgets/app_action_sheet.dart';
import '../../core/widgets/app_button.dart';
import '../../core/widgets/app_card.dart';
import '../../core/widgets/avatar_initials.dart';
import '../../core/widgets/section_title.dart';
import '../../core/widgets/status_pill.dart';
import '../../state/app_state.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final session = state.session;
    if (session == null) return const SizedBox.shrink();

    final driver = session.driver;
    final profile = session.profile;
    final vehicle = driver.vehicle;

    return SafeArea(
      bottom: false,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(18, 18, 18, 28),
        children: [
          const Text(
            'Profil',
            style: TextStyle(
              fontSize: 24,
              height: 1.15,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.8,
            ),
          ),
          const SizedBox(height: 4),
          const Text(
            'Identitas driver dan akun aplikasi Anda.',
            style: TextStyle(fontSize: 11.5, color: AppColors.inkMuted),
          ),
          const SizedBox(height: 18),
          AppCard(
            padding: const EdgeInsets.all(18),
            child: Column(
              children: [
                Row(
                  children: [
                    AvatarInitials(name: driver.name, size: 58),
                    const SizedBox(width: 13),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            driver.name,
                            style: const TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.4,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            profile.email,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 10.5,
                              color: AppColors.inkMuted,
                            ),
                          ),
                          const SizedBox(height: 7),
                          Row(
                            children: [
                              StatusPill(
                                label: driver.status,
                                color: driver.status == 'Aktif'
                                    ? AppColors.brandDeep
                                    : AppColors.warnInk,
                                background: driver.status == 'Aktif'
                                    ? AppColors.brandSoft
                                    : AppColors.warnSoft,
                                icon: Icons.circle,
                                compact: true,
                              ),
                              const SizedBox(width: 5),
                              StatusPill.fit(driver.fit, compact: true),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FBFA),
                    borderRadius: BorderRadius.circular(13),
                  ),
                  child: Row(
                    children: [
                      const Icon(
                        Icons.star_rounded,
                        size: 19,
                        color: Color(0xFFF9BD35),
                      ),
                      const SizedBox(width: 7),
                      Text(
                        driver.rating.toStringAsFixed(1),
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(width: 5),
                      const Text(
                        'rating driver',
                        style: TextStyle(
                          fontSize: 10,
                          color: AppColors.inkMuted,
                        ),
                      ),
                      const Spacer(),
                      Text(
                        '${driver.completedToday} selesai hari ini',
                        style: const TextStyle(
                          fontSize: 10,
                          color: AppColors.inkMuted,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          AppCard(
            child: Column(
              children: [
                const SectionTitle(
                  title: 'Informasi driver',
                  subtitle: 'Data operasional dari panel admin',
                ),
                const SizedBox(height: 12),
                _ProfileRow(
                  icon: Icons.phone_outlined,
                  label: 'Nomor telepon',
                  value: driver.phone,
                ),
                _ProfileRow(
                  icon: Icons.location_on_outlined,
                  label: 'Area operasional',
                  value: driver.area,
                ),
                _ProfileRow(
                  icon: Icons.assignment_ind_outlined,
                  label: 'Kesiapan',
                  value: driver.isReady
                      ? 'Siap menerima penugasan'
                      : 'Perlu pemeriksaan admin',
                  valueColor: driver.isReady
                      ? AppColors.brandDeep
                      : AppColors.warnInk,
                  last: true,
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          AppCard(
            child: Column(
              children: [
                SectionTitle(
                  title: 'Kendaraan',
                  subtitle: vehicle == null
                      ? 'Belum dihubungkan admin'
                      : '${vehicle.plate} · ${vehicle.type}',
                ),
                const SizedBox(height: 12),
                if (vehicle == null)
                  const Text(
                    'Hubungi Super Admin untuk menghubungkan kendaraan ke akun driver.',
                    style: TextStyle(
                      fontSize: 10.5,
                      height: 1.45,
                      color: AppColors.inkMuted,
                    ),
                  )
                else ...[
                  _ProfileRow(
                    icon: Icons.inventory_2_outlined,
                    label: 'Kapasitas',
                    value: '${vehicle.capacityKg.toStringAsFixed(0)} kg',
                  ),
                  _ProfileRow(
                    icon: Icons.ac_unit_rounded,
                    label: 'Cold chain',
                    value: vehicle.coldChain ? 'Tersedia' : 'Tidak tersedia',
                  ),
                  _ProfileRow(
                    icon: Icons.build_outlined,
                    label: 'Status P2H',
                    value: vehicle.p2h,
                    valueColor: vehicle.p2h == 'Lulus'
                        ? AppColors.brandDeep
                        : AppColors.warnInk,
                    last: true,
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 12),
          AppCard(
            color: AppColors.brandSoft,
            borderColor: const Color(0xFFD6ECE5),
            child: const Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(
                  Icons.admin_panel_settings_outlined,
                  size: 20,
                  color: AppColors.brandDeep,
                ),
                SizedBox(width: 9),
                Expanded(
                  child: Text(
                    'Akun dan kendaraan driver dikelola Super Admin melalui portal JAMS. Hubungi admin jika ada data yang perlu diubah.',
                    style: TextStyle(
                      fontSize: 10.5,
                      height: 1.5,
                      color: AppColors.brandDeep,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          AppButton(
            label: 'Keluar dari akun',
            icon: Icons.logout_rounded,
            variant: AppButtonVariant.danger,
            onPressed: state.busy ? null : () => _signOut(context),
          ),
          const SizedBox(height: 12),
          const Center(
            child: Text(
              'JAMS Driver · v1.0.0',
              style: TextStyle(fontSize: 9.5, color: AppColors.inkFaint),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _signOut(BuildContext context) async {
    final state = AppScope.of(context);
    final result = await showAppActionSheet(
      context,
      title: 'Keluar dari akun?',
      description: 'Anda perlu login kembali untuk mengakses job.',
      confirmLabel: 'Keluar',
      danger: true,
    );

    if (result?.confirmed == true) {
      await state.signOut();
    }
  }
}

class _ProfileRow extends StatelessWidget {
  const _ProfileRow({
    required this.icon,
    required this.label,
    required this.value,
    this.valueColor,
    this.last = false,
  });

  final IconData icon;
  final String label;
  final String value;
  final Color? valueColor;
  final bool last;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10),
      decoration: BoxDecoration(
        border: last
            ? null
            : const Border(bottom: BorderSide(color: AppColors.line)),
      ),
      child: Row(
        children: [
          Icon(icon, size: 16, color: AppColors.inkMuted),
          const SizedBox(width: 9),
          Expanded(
            child: Text(
              label,
              style: const TextStyle(
                fontSize: 10.5,
                color: AppColors.inkMuted,
              ),
            ),
          ),
          Text(
            value,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: valueColor ?? AppColors.inkSoft,
            ),
          ),
        ],
      ),
    );
  }
}
