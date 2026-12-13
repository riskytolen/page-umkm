import 'package:supabase_flutter/supabase_flutter.dart';

import 'models/driver_job.dart';
import 'models/driver_session.dart';

class DriverRepositoryException implements Exception {
  DriverRepositoryException(this.message);

  final String message;

  @override
  String toString() => message;
}

class DriverRepository {
  DriverRepository({SupabaseClient? client}) : _providedClient = client;

  final SupabaseClient? _providedClient;

  SupabaseClient get _client => _providedClient ?? Supabase.instance.client;

  bool get hasSession => _client.auth.currentSession != null;

  Future<DriverSession?> loadSession() async {
    final user = _client.auth.currentUser;
    if (user == null) return null;

    final profileJson = await _client
        .from('profiles')
        .select()
        .eq('id', user.id)
        .maybeSingle();

    if (profileJson == null ||
        profileJson['role'] != 'driver' ||
        profileJson['is_active'] != true) {
      await _client.auth.signOut();
      throw DriverRepositoryException(
        'Akun ini bukan akun driver yang aktif. Hubungi Super Admin JAMS.',
      );
    }

    final driverJson = await _client
        .from('drivers')
        .select('*, vehicles(*)')
        .eq('auth_user_id', user.id)
        .maybeSingle();

    if (driverJson == null ||
        driverJson['is_active'] != true ||
        driverJson['archived_at'] != null) {
      await _client.auth.signOut();
      throw DriverRepositoryException(
        'Data driver tidak aktif atau sedang diarsipkan. Hubungi admin.',
      );
    }

    await _touchLastSeen();

    return DriverSession(
      profile: DriverProfile.fromMap(profileJson),
      driver: DriverInfo.fromMap(driverJson),
    );
  }

  Future<DriverSession> signIn({
    required String email,
    required String password,
  }) async {
    try {
      await _client.auth.signInWithPassword(
        email: email.trim(),
        password: password,
      );
    } on AuthException catch (error) {
      throw DriverRepositoryException(_authMessage(error.message));
    }

    final session = await loadSession();
    if (session == null) {
      throw DriverRepositoryException('Session login tidak ditemukan.');
    }
    return session;
  }

  Future<List<DriverJob>> fetchJobs(String driverId) async {
    final rows = await _client
        .from('orders')
        .select('*, customers(name, phone, pickup_address)')
        .eq('driver_id', driverId)
        .order('created_at', ascending: false);

    return rows
        .map((row) => DriverJob.fromMap(Map<String, dynamic>.from(row)))
        .toList(growable: false);
  }

  Future<void> performAction({
    required String orderCode,
    required String action,
    String? note,
  }) async {
    try {
      await _client.rpc(
        'driver_order_action',
        params: {
          'p_order_code': orderCode,
          'p_action': action,
          'p_note': note == null || note.trim().isEmpty ? null : note.trim(),
        },
      );
    } on PostgrestException catch (error) {
      throw DriverRepositoryException(_databaseMessage(error.message));
    }
  }

  Future<void> changePassword(String password) async {
    try {
      await _client.auth.updateUser(UserAttributes(password: password));
      await _client.rpc('driver_mark_password_changed');
    } on AuthException catch (error) {
      throw DriverRepositoryException(_authMessage(error.message));
    } on PostgrestException catch (error) {
      throw DriverRepositoryException(_databaseMessage(error.message));
    }
  }

  Future<void> signOut() async {
    await _client.auth.signOut();
  }

  Future<void> _touchLastSeen() async {
    try {
      await _client.rpc('driver_touch_last_seen');
    } catch (_) {
      // Fitur statistik terakhir login tidak boleh memblokir operasional.
    }
  }

  String _authMessage(String message) {
    final normalized = message.toLowerCase();
    if (normalized.contains('invalid login credentials')) {
      return 'Email atau password salah.';
    }
    if (normalized.contains('email not confirmed')) {
      return 'Email belum dikonfirmasi. Hubungi Super Admin.';
    }
    if (normalized.contains('banned') || normalized.contains('disabled')) {
      return 'Akun driver sedang dinonaktifkan. Hubungi Super Admin.';
    }
    if (normalized.contains('rate limit')) {
      return 'Terlalu banyak percobaan. Coba lagi beberapa saat lagi.';
    }
    return 'Login gagal. Periksa koneksi dan data akun Anda.';
  }

  String _databaseMessage(String message) {
    if (message.contains('Akun driver tidak aktif')) {
      return 'Akun driver tidak aktif. Hubungi Super Admin.';
    }
    if (message.contains('Order tidak ditemukan')) {
      return 'Order tidak ditemukan atau bukan tugas Anda.';
    }
    if (message.contains('belum siap')) {
      return 'Order belum siap untuk tahap pengantaran.';
    }
    if (message.contains('belum dalam proses')) {
      return 'Order belum berada dalam proses pengantaran.';
    }
    if (message.contains('Kendala hanya')) {
      return 'Kendala hanya dapat dilaporkan pada order aktif.';
    }
    return 'Aksi gagal diproses. Periksa koneksi lalu coba lagi.';
  }
}
