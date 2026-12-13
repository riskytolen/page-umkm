class DriverProfile {
  const DriverProfile({
    required this.id,
    required this.email,
    required this.fullName,
    this.lastSeenAt,
    this.mustChangePassword = false,
  });

  final String id;
  final String email;
  final String fullName;
  final DateTime? lastSeenAt;
  final bool mustChangePassword;

  factory DriverProfile.fromMap(Map<String, dynamic> map) {
    return DriverProfile(
      id: map['id'] as String,
      email: (map['email'] as String?) ?? '',
      fullName: (map['full_name'] as String?) ?? 'Driver',
      lastSeenAt: _date(map['last_seen_at']),
      mustChangePassword: map['must_change_password'] == true,
    );
  }
}

class DriverVehicle {
  const DriverVehicle({
    required this.id,
    required this.plate,
    required this.type,
    required this.capacityKg,
    required this.coldChain,
    required this.p2h,
    required this.odometerKm,
  });

  final String id;
  final String plate;
  final String type;
  final double capacityKg;
  final bool coldChain;
  final String p2h;
  final int odometerKm;

  factory DriverVehicle.fromMap(Map<String, dynamic> map) {
    return DriverVehicle(
      id: map['id'] as String,
      plate: (map['plate'] as String?) ?? '-',
      type: (map['type'] as String?) ?? '-',
      capacityKg: (map['capacity_kg'] as num?)?.toDouble() ?? 0,
      coldChain: (map['cold_chain'] as bool?) ?? false,
      p2h: (map['p2h'] as String?) ?? 'Belum',
      odometerKm: (map['odometer_km'] as num?)?.toInt() ?? 0,
    );
  }
}

class DriverInfo {
  const DriverInfo({
    required this.id,
    required this.name,
    required this.phone,
    required this.area,
    required this.status,
    required this.fit,
    required this.rating,
    required this.completedToday,
    this.vehicle,
  });

  final String id;
  final String name;
  final String phone;
  final String area;
  final String status;
  final String fit;
  final double rating;
  final int completedToday;
  final DriverVehicle? vehicle;

  bool get isReady => status == 'Aktif' && fit == 'Lulus';

  factory DriverInfo.fromMap(Map<String, dynamic> map) {
    final vehicleJson = map['vehicles'];
    return DriverInfo(
      id: map['id'] as String,
      name: (map['name'] as String?) ?? 'Driver',
      phone: (map['phone'] as String?) ?? '-',
      area: (map['area'] as String?) ?? '-',
      status: (map['status'] as String?) ?? 'Off',
      fit: (map['fit'] as String?) ?? 'Belum',
      rating: (map['rating'] as num?)?.toDouble() ?? 0,
      completedToday: (map['completed_today'] as num?)?.toInt() ?? 0,
      vehicle: vehicleJson is Map<String, dynamic>
          ? DriverVehicle.fromMap(vehicleJson)
          : null,
    );
  }
}

class DriverSession {
  const DriverSession({required this.profile, required this.driver});

  final DriverProfile profile;
  final DriverInfo driver;
}

DateTime? _date(Object? value) {
  if (value is! String || value.isEmpty) return null;
  return DateTime.tryParse(value)?.toLocal();
}
