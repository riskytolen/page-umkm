import 'dart:math';
import 'dart:typed_data';

import 'package:flutter/widgets.dart';

import '../data/driver_repository.dart';
import '../data/models/driver_job.dart';
import '../data/models/driver_session.dart';
import '../data/models/field_data.dart';

class AppState extends ChangeNotifier {
  AppState({DriverRepository? repository})
    : _repository = repository ?? DriverRepository();

  final DriverRepository _repository;
  final Random _random = Random();

  bool booting = true;
  bool busy = false;
  bool refreshing = false;
  String? error;
  String? actionError;
  DriverSession? session;
  List<DriverJob> jobs = const [];
  DriverReadiness? readiness;
  List<P2HChecklistItem> p2hChecklist = const [];
  List<TemperatureReading> temperatureReadings = const [];
  List<OrderProof> orderProofs = const [];
  List<CashReceipt> cashReceipts = const [];
  DateTime? lastSync;

  bool get isSignedIn => session != null;
  bool get mustChangePassword => session?.profile.mustChangePassword ?? false;
  List<DriverJob> get activeJobs =>
      jobs.where((job) => job.isActive).toList(growable: false);
  List<DriverJob> get historyJobs =>
      jobs.where((job) => !job.isActive).toList(growable: false);

  FitCheck? get todayFit => readiness?.fit;
  P2HCheck? get todayP2h => readiness?.p2h;
  bool get fitPassedToday => readiness?.fitPassed == true;
  bool get p2hPassedToday => readiness?.p2hPassed == true;
  bool get hasVehicle => session?.driver.vehicle != null;
  bool get isReadyForDuty =>
      session?.driver.status == 'Aktif' &&
      hasVehicle &&
      fitPassedToday &&
      p2hPassedToday;

  List<P2HChecklistItem> get applicableChecklist {
    final vehicle = session?.driver.vehicle;
    if (vehicle == null) return const [];
    final activeVersion = p2hChecklist.isEmpty
        ? 1
        : p2hChecklist
              .map((item) => item.version)
              .reduce((a, b) => a > b ? a : b);
    return p2hChecklist
        .where(
          (item) =>
              item.version == activeVersion &&
              item.appliesTo(
                vehicleType: vehicle.type,
                coldChain: vehicle.coldChain,
              ),
        )
        .toList(growable: false)
      ..sort((a, b) => a.sortOrder.compareTo(b.sortOrder));
  }

  TemperatureThreshold? thresholdFor(String service) =>
      readiness?.thresholdFor(service);

  TemperatureReading? readingFor(String orderCode, String stage) {
    for (final reading in temperatureReadings) {
      if (reading.orderCode == orderCode && reading.stage == stage) {
        return reading;
      }
    }
    return null;
  }

  OrderProof? proofFor(String orderCode, String type) {
    for (final proof in orderProofs) {
      if (proof.orderCode == orderCode && proof.type == type) return proof;
    }
    return null;
  }

  CashReceipt? receiptFor(String orderCode) {
    for (final receipt in cashReceipts) {
      if (receipt.orderCode == orderCode) return receipt;
    }
    return null;
  }

  Future<void> bootstrap() async {
    try {
      session = await _repository.loadSession();
      if (session != null) {
        await _loadOperationalData(session!.driver.id);
      }
    } catch (exception) {
      error = _message(exception);
      await _repository.signOut();
      _clearSessionData();
    } finally {
      booting = false;
      notifyListeners();
    }
  }

  Future<bool> signIn({required String email, required String password}) async {
    busy = true;
    error = null;
    actionError = null;
    notifyListeners();

    try {
      session = await _repository.signIn(email: email, password: password);
      await _loadOperationalData(session!.driver.id);
      return true;
    } catch (exception) {
      error = _message(exception);
      return false;
    } finally {
      busy = false;
      notifyListeners();
    }
  }

  Future<void> refresh({bool silent = false}) async {
    if (silent) {
      refreshing = true;
      notifyListeners();
    }

    try {
      final nextSession = await _repository.loadSession();
      if (nextSession == null) {
        _clearSessionData();
        return;
      }
      session = nextSession;
      await _loadOperationalData(nextSession.driver.id);
      error = null;
    } catch (exception) {
      error = _message(exception);
      if (exception is DriverRepositoryException &&
          exception.message.contains('bukan akun driver')) {
        _clearSessionData();
      }
    } finally {
      refreshing = false;
      notifyListeners();
    }
  }

  Future<void> _loadOperationalData(String driverId) async {
    final results = await Future.wait<Object?>([
      _repository.fetchJobs(driverId),
      _repository.fetchReadiness(),
      _repository.fetchP2HChecklist(),
      _repository.fetchTemperatureReadings(),
      _repository.fetchOrderProofs(),
      _repository.fetchCashReceipts(),
    ]);
    jobs = results[0] as List<DriverJob>;
    readiness = results[1] as DriverReadiness;
    p2hChecklist = results[2] as List<P2HChecklistItem>;
    temperatureReadings = results[3] as List<TemperatureReading>;
    orderProofs = results[4] as List<OrderProof>;
    cashReceipts = results[5] as List<CashReceipt>;
    lastSync = DateTime.now();
  }

  void _clearSessionData() {
    session = null;
    jobs = const [];
    readiness = null;
    p2hChecklist = const [];
    temperatureReadings = const [];
    orderProofs = const [];
    cashReceipts = const [];
  }

  Future<String?> performAction({
    required String orderCode,
    required String action,
    String? note,
  }) async {
    if (busy) return 'Aksi sebelumnya masih diproses.';
    busy = true;
    actionError = null;
    notifyListeners();

    try {
      await _repository.performAction(
        orderCode: orderCode,
        action: action,
        note: note,
      );
      await refresh();
      return null;
    } catch (exception) {
      final message = _message(exception);
      actionError = message;
      return message;
    } finally {
      busy = false;
      notifyListeners();
    }
  }

  Future<String?> submitFitToWork(Map<String, bool> answers, {String? note}) {
    return _runFieldAction(() async {
      await _repository.submitFitToWork(answers, note: note);
    });
  }

  Future<String?> submitP2H({
    required int odometerKm,
    required List<P2HAnswerDraft> answers,
    Uint8List? overallPhoto,
    String? note,
  }) {
    final driver = session?.driver;
    final vehicle = driver?.vehicle;
    if (driver == null || vehicle == null) {
      return Future.value('Kendaraan driver belum diatur admin.');
    }
    for (final answer in answers) {
      if (answer.status == 'Tidak baik' && answer.photoBytes == null) {
        return Future.value('Foto wajib untuk setiap temuan P2H.');
      }
    }
    return _runFieldAction(() async {
      final payload = <Map<String, dynamic>>[];
      for (final answer in answers) {
        String? photoPath;
        if (answer.status == 'Tidak baik' && answer.photoBytes != null) {
          photoPath = await _uploadP2HEvidence(driver.id, answer.photoBytes!);
        }
        payload.add({
          'code': answer.code,
          'status': answer.status,
          'note': _nullable(answer.note),
          'photo_path': photoPath,
        });
      }
      String? overallPath;
      if (overallPhoto != null) {
        overallPath = await _uploadP2HEvidence(driver.id, overallPhoto);
      }
      await _repository.submitP2H(
        vehicleId: vehicle.id,
        odometerKm: odometerKm,
        answers: payload,
        overallPhotoPath: overallPath,
        note: note,
      );
    });
  }

  Future<String?> submitTemperature({
    required String orderCode,
    required String stage,
    required double tempC,
    required Uint8List photoBytes,
  }) {
    return _runFieldAction(() async {
      final path = await _uploadOrderEvidence(orderCode, photoBytes);
      await _repository.submitTemperature(
        orderCode: orderCode,
        stage: stage,
        tempC: tempC,
        photoPath: path,
      );
    });
  }

  Future<String?> confirmPickup({
    required String orderCode,
    required double actualWeightKg,
    required Uint8List photoBytes,
    String? note,
  }) {
    return _runFieldAction(() async {
      final path = await _uploadOrderEvidence(orderCode, photoBytes);
      await _repository.confirmPickup(
        orderCode: orderCode,
        actualWeightKg: actualWeightKg,
        photoPath: path,
        note: note,
      );
    });
  }

  Future<String?> submitDropoff({
    required String orderCode,
    required String recipientName,
    required Uint8List photoBytes,
    String? note,
  }) {
    return _runFieldAction(() async {
      final path = await _uploadOrderEvidence(orderCode, photoBytes);
      await _repository.submitDropoff(
        orderCode: orderCode,
        recipientName: recipientName,
        photoPath: path,
        note: note,
      );
    });
  }

  Future<String?> recordCashReceipt({
    required String orderCode,
    required int amount,
    String? note,
  }) {
    return _runFieldAction(() async {
      await _repository.recordCashReceipt(
        orderCode: orderCode,
        amount: amount,
        note: note,
      );
    });
  }

  Future<String?> _runFieldAction(Future<void> Function() action) async {
    if (busy) return 'Aksi sebelumnya masih diproses.';
    busy = true;
    actionError = null;
    notifyListeners();

    try {
      await action();
      await refresh();
      return null;
    } catch (exception) {
      final message = _message(exception);
      actionError = message;
      return message;
    } finally {
      busy = false;
      notifyListeners();
    }
  }

  Future<String> _uploadOrderEvidence(String orderCode, Uint8List bytes) async {
    final path = 'orders/$orderCode/${_evidenceFileName()}';
    return _repository.uploadEvidence(path: path, bytes: bytes);
  }

  Future<String> _uploadP2HEvidence(String driverId, Uint8List bytes) async {
    final path = 'p2h/$driverId/${_evidenceFileName()}';
    return _repository.uploadEvidence(path: path, bytes: bytes);
  }

  String _evidenceFileName() {
    final suffix = _random.nextInt(1 << 32).toRadixString(16);
    return '${DateTime.now().microsecondsSinceEpoch}-$suffix.jpg';
  }

  String? _nullable(String? value) {
    final trimmed = value?.trim();
    return trimmed == null || trimmed.isEmpty ? null : trimmed;
  }

  Future<String?> changePassword(String password) async {
    if (busy) return 'Permintaan sebelumnya masih diproses.';
    busy = true;
    error = null;
    notifyListeners();

    try {
      await _repository.changePassword(password);
      await refresh();
      if (mustChangePassword) {
        return error ??
            'Password berubah, tetapi status akun belum tersinkron. Coba muat ulang.';
      }
      return null;
    } catch (exception) {
      final message = _message(exception);
      error = message;
      return message;
    } finally {
      busy = false;
      notifyListeners();
    }
  }

  Future<void> signOut() async {
    busy = true;
    notifyListeners();
    try {
      await _repository.signOut();
    } finally {
      _clearSessionData();
      error = null;
      actionError = null;
      busy = false;
      notifyListeners();
    }
  }

  void clearError() {
    error = null;
    actionError = null;
    notifyListeners();
  }

  String _message(Object exception) {
    if (exception is DriverRepositoryException) return exception.message;
    return 'Tidak dapat terhubung ke server. Periksa jaringan Anda.';
  }
}

class AppScope extends InheritedNotifier<AppState> {
  const AppScope({required this.state, required super.child, super.key})
    : super(notifier: state);

  final AppState state;

  static AppState of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<AppScope>();
    assert(scope != null, 'AppScope belum tersedia di widget tree.');
    return scope!.state;
  }
}
