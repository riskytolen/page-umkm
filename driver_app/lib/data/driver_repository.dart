import 'dart:typed_data';

import 'package:supabase_flutter/supabase_flutter.dart';

import 'models/driver_job.dart';
import 'models/driver_session.dart';
import 'models/field_data.dart';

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

  Future<DriverReadiness> fetchReadiness() async {
    try {
      final result = await _client.rpc('driver_work_readiness');
      if (result is Map) {
        return DriverReadiness.fromMap(Map<String, dynamic>.from(result));
      }
      throw DriverRepositoryException('Status kesiapan tidak dapat dibaca.');
    } on PostgrestException catch (error) {
      throw DriverRepositoryException(_databaseMessage(error.message));
    }
  }

  Future<List<P2HChecklistItem>> fetchP2HChecklist() async {
    final rows = await _client
        .from('p2h_checklist_items')
        .select()
        .eq('active', true)
        .order('sort_order', ascending: true);
    return rows
        .map((row) => P2HChecklistItem.fromMap(Map<String, dynamic>.from(row)))
        .toList(growable: false);
  }

  Future<List<TemperatureReading>> fetchTemperatureReadings() async {
    final rows = await _client
        .from('temperature_readings')
        .select('*, orders!inner(code)')
        .order('checked_at', ascending: false);
    return rows
        .expand((row) {
          final map = Map<String, dynamic>.from(row);
          final order = map['orders'];
          final code = order is Map ? (order['code'] as String?) : null;
          if (code == null || code.isEmpty) return const <TemperatureReading>[];
          return [TemperatureReading.fromMap(map, orderCode: code)];
        })
        .toList(growable: false);
  }

  Future<List<OrderProof>> fetchOrderProofs() async {
    final rows = await _client
        .from('order_proofs')
        .select('*, orders!inner(code)')
        .order('created_at', ascending: false);
    return rows
        .expand((row) {
          final map = Map<String, dynamic>.from(row);
          final order = map['orders'];
          final code = order is Map ? (order['code'] as String?) : null;
          if (code == null || code.isEmpty) return const <OrderProof>[];
          return [OrderProof.fromMap(map, orderCode: code)];
        })
        .toList(growable: false);
  }

  Future<List<CashReceipt>> fetchCashReceipts() async {
    final rows = await _client
        .from('driver_cash_receipts')
        .select('*, orders!inner(code)')
        .order('received_at', ascending: false);
    return rows
        .expand((row) {
          final map = Map<String, dynamic>.from(row);
          final order = map['orders'];
          final code = order is Map ? (order['code'] as String?) : null;
          if (code == null || code.isEmpty) return const <CashReceipt>[];
          return [CashReceipt.fromMap(map, orderCode: code)];
        })
        .toList(growable: false);
  }

  Future<String> uploadEvidence({
    required String path,
    required Uint8List bytes,
  }) async {
    try {
      await _client.storage
          .from('jams-evidence')
          .uploadBinary(
            path,
            bytes,
            fileOptions: const FileOptions(
              contentType: 'image/jpeg',
              upsert: false,
            ),
          );
      return path;
    } on StorageException catch (error) {
      throw DriverRepositoryException(_storageMessage(error.message));
    } catch (_) {
      throw DriverRepositoryException(
        'Foto gagal diunggah. Periksa koneksi lalu coba lagi.',
      );
    }
  }

  Future<void> submitFitToWork(
    Map<String, bool> answers, {
    String? note,
  }) async {
    await _callRpc('driver_submit_fit_to_work', {
      'p_answers': answers,
      'p_note': _nullableText(note),
    });
  }

  Future<void> submitP2H({
    required String vehicleId,
    required int odometerKm,
    required List<Map<String, dynamic>> answers,
    String? overallPhotoPath,
    String? note,
  }) async {
    await _callRpc('driver_submit_p2h', {
      'p_vehicle_id': vehicleId,
      'p_odometer_km': odometerKm,
      'p_answers': answers,
      'p_overall_photo_path': overallPhotoPath,
      'p_note': _nullableText(note),
    });
  }

  Future<void> submitTemperature({
    required String orderCode,
    required String stage,
    required double tempC,
    required String photoPath,
  }) async {
    await _callRpc('driver_submit_temperature', {
      'p_order_code': orderCode,
      'p_stage': stage,
      'p_temp_c': tempC,
      'p_photo_path': photoPath,
    });
  }

  Future<void> confirmPickup({
    required String orderCode,
    required double actualWeightKg,
    required String photoPath,
    String? note,
  }) async {
    await _callRpc('driver_confirm_pickup', {
      'p_order_code': orderCode,
      'p_actual_weight_kg': actualWeightKg,
      'p_photo_path': photoPath,
      'p_note': _nullableText(note),
    });
  }

  Future<void> submitDropoff({
    required String orderCode,
    required String recipientName,
    required String photoPath,
    String? note,
  }) async {
    await _callRpc('driver_submit_dropoff', {
      'p_order_code': orderCode,
      'p_recipient_name': recipientName,
      'p_photo_path': photoPath,
      'p_note': _nullableText(note),
    });
  }

  Future<void> recordCashReceipt({
    required String orderCode,
    required int amount,
    String? note,
  }) async {
    await _callRpc('driver_record_cash_receipt', {
      'p_order_code': orderCode,
      'p_amount': amount,
      'p_note': _nullableText(note),
    });
  }

  Future<void> _callRpc(String name, Map<String, dynamic> params) async {
    try {
      await _client.rpc(name, params: params);
    } on PostgrestException catch (error) {
      throw DriverRepositoryException(_databaseMessage(error.message));
    }
  }

  String? _nullableText(String? value) {
    final trimmed = value?.trim();
    return trimmed == null || trimmed.isEmpty ? null : trimmed;
  }

  String _storageMessage(String message) {
    final normalized = message.toLowerCase();
    if (normalized.contains('policy') ||
        normalized.contains('not authorized') ||
        normalized.contains('row-level')) {
      return 'Anda tidak memiliki akses untuk mengunggah foto ini.';
    }
    if (normalized.contains('size') || normalized.contains('too large')) {
      return 'Ukuran foto melebihi batas 5 MB.';
    }
    if (normalized.contains('mime')) {
      return 'Format foto harus JPG, PNG, atau WebP.';
    }
    return 'Foto gagal diunggah. Periksa koneksi lalu coba lagi.';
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
    if (message.contains('Gunakan formulir bukti')) {
      return 'Perbarui aplikasi: gunakan formulir bukti pickup/drop-off.';
    }
    if (message.contains('Batas suhu layanan belum diatur')) {
      return 'Batas suhu layanan belum diatur admin.';
    }
    if (message.contains('suhu') && message.contains('menyimpang')) {
      return 'Suhu di luar ambang. Menunggu keputusan admin sebelum lanjut.';
    }
    if (message.contains('sudah dicatat')) {
      return 'Data untuk tahap ini sudah tercatat. Muat ulang halaman.';
    }
    if (message.contains('Foto')) {
      return 'Foto bukti wajib diunggah dan belum tersimpan di server.';
    }
    if (message.contains('Fit to Work')) {
      return 'Lengkapi dan lulus Fit to Work hari ini terlebih dahulu.';
    }
    if (message.contains('P2H')) {
      return 'P2H kendaraan belum lulus atau belum lengkap.';
    }
    if (message.contains('Kendaraan')) {
      return 'Kendaraan driver belum diatur atau tidak sesuai penugasan.';
    }
    if (message.contains('Suhu awal')) {
      return 'Catat suhu awal atau tunggu keputusan admin terlebih dahulu.';
    }
    if (message.contains('Suhu tiba')) {
      return 'Catat suhu tiba atau tunggu keputusan admin terlebih dahulu.';
    }
    if (message.contains('Berat aktual')) {
      return 'Berat aktual tidak valid.';
    }
    if (message.contains('Nama penerima')) {
      return 'Nama penerima wajib diisi.';
    }
    if (message.contains('bukan pembayaran COD') ||
        message.contains('pembayaran COD')) {
      return 'Order ini bukan penagihan COD.';
    }
    if (message.contains('Nominal uang')) {
      return 'Nominal uang diterima tidak valid.';
    }
    if (message.contains('Titik penagihan COD')) {
      return 'Titik penagihan COD belum diatur dengan benar.';
    }
    if (message.contains('terlalu panjang')) {
      return 'Catatan terlalu panjang.';
    }
    if (message.contains('tidak valid')) {
      return 'Data yang dikirim tidak valid. Periksa kembali isian.';
    }
    return 'Aksi gagal diproses. Periksa koneksi lalu coba lagi.';
  }
}
