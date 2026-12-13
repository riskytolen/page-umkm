import 'package:flutter/widgets.dart';

import '../data/driver_repository.dart';
import '../data/models/driver_job.dart';
import '../data/models/driver_session.dart';

class AppState extends ChangeNotifier {
  AppState({DriverRepository? repository})
    : _repository = repository ?? DriverRepository();

  final DriverRepository _repository;

  bool booting = true;
  bool busy = false;
  bool refreshing = false;
  String? error;
  String? actionError;
  DriverSession? session;
  List<DriverJob> jobs = const [];
  DateTime? lastSync;

  bool get isSignedIn => session != null;
  bool get mustChangePassword => session?.profile.mustChangePassword ?? false;
  List<DriverJob> get activeJobs =>
      jobs.where((job) => job.isActive).toList(growable: false);
  List<DriverJob> get historyJobs =>
      jobs.where((job) => !job.isActive).toList(growable: false);

  Future<void> bootstrap() async {
    try {
      session = await _repository.loadSession();
      if (session != null) {
        jobs = await _repository.fetchJobs(session!.driver.id);
        lastSync = DateTime.now();
      }
    } catch (exception) {
      error = _message(exception);
      await _repository.signOut();
      session = null;
      jobs = const [];
    } finally {
      booting = false;
      notifyListeners();
    }
  }

  Future<bool> signIn({
    required String email,
    required String password,
  }) async {
    busy = true;
    error = null;
    actionError = null;
    notifyListeners();

    try {
      session = await _repository.signIn(email: email, password: password);
      jobs = await _repository.fetchJobs(session!.driver.id);
      lastSync = DateTime.now();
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
        session = null;
        jobs = const [];
        return;
      }
      session = nextSession;
      jobs = await _repository.fetchJobs(nextSession.driver.id);
      lastSync = DateTime.now();
      error = null;
    } catch (exception) {
      error = _message(exception);
      if (exception is DriverRepositoryException &&
          exception.message.contains('bukan akun driver')) {
        session = null;
        jobs = const [];
      }
    } finally {
      refreshing = false;
      notifyListeners();
    }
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
      session = null;
      jobs = const [];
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
  const AppScope({
    required AppState state,
    required super.child,
    super.key,
  }) : super(notifier: state);

  static AppState of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<AppScope>();
    assert(scope != null, 'AppScope belum tersedia di widget tree.');
    return scope!.notifier!;
  }
}
