# TrekWatch Pro — Smart Trekker Safety & Emergency Alert System
### Project Report (companion to the interactive prototype)

> The clickable UI prototype lives in **`TrekWatch Pro.dc.html`** — open it to demo login → dashboard → planner → live map → weather → SOS → admin → profile. This document supplies the architecture, database, and report sections expected for an MCA final-year submission.

---

## 1. Abstract
TrekWatch Pro is a web-based safety platform for trekkers, hikers, and mountain climbers. It combines GPS-based live location tracking, weather-risk intelligence (OpenWeatherMap), a one-tap emergency SOS that broadcasts location to emergency contacts, and an admin console for monitoring active expeditions. The system computes a per-trek **Safety Score** and raises **risk-level alerts (Low / Medium / High)** from live weather conditions.

## 2. Objectives
- Centralise trek planning, tracking, and emergency response in one app.
- Reduce mountain emergency response time via instant location broadcast.
- Give administrators real-time visibility of all active treks and SOS events.

---

## 3. Technology Stack
| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript, Bootstrap 5 |
| Backend | ASP.NET Core MVC (.NET 8) |
| Database | SQL Server |
| ORM | Entity Framework Core |
| Auth | ASP.NET Identity + BCrypt password hashing |
| APIs | OpenWeatherMap (weather), Google Maps JS API (maps/GPS) |
| Email | SMTP via `MailKit` |

---

## 4. System Architecture
A classic **3-tier MVC** architecture:

```
┌─────────────────────────────────────────────────────┐
│  Presentation (Views + Bootstrap + Google Maps JS)   │
├─────────────────────────────────────────────────────┤
│  Application (Controllers, Services, API integration) │
│   AuthService · TrekService · LocationService         │
│   WeatherService · SOSService · SafetyScoreService    │
├─────────────────────────────────────────────────────┤
│  Data Access (EF Core DbContext + Repositories)       │
├─────────────────────────────────────────────────────┤
│  SQL Server  ◄── External APIs: OpenWeatherMap, Maps  │
└─────────────────────────────────────────────────────┘
```

Real-time location updates use **SignalR** to push coordinates from the client to the server and to the admin dashboard.

---

## 5. Database Schema

**Users**
| Column | Type | Notes |
|---|---|---|
| UserId | INT, PK, Identity | |
| FullName | NVARCHAR(100) | |
| Email | NVARCHAR(150) | Unique |
| PasswordHash | NVARCHAR(MAX) | BCrypt |
| Phone | NVARCHAR(20) | |
| BloodGroup | NVARCHAR(5) | |
| MedicalNotes | NVARCHAR(500) | |
| Role | NVARCHAR(20) | Trekker / Admin |
| CreatedAt | DATETIME | |

**Trips**
| Column | Type | Notes |
|---|---|---|
| TripId | INT, PK | |
| UserId | INT, FK → Users | |
| Destination | NVARCHAR(150) | |
| Region | NVARCHAR(100) | |
| StartDate | DATE | |
| DurationDays | INT | |
| RouteDetails | NVARCHAR(MAX) | |
| DistanceKm | DECIMAL(6,2) | |
| Difficulty | NVARCHAR(20) | Easy/Moderate/Hard |
| Status | NVARCHAR(20) | Upcoming/Active/Completed |

**Locations**
| Column | Type | Notes |
|---|---|---|
| LocationId | BIGINT, PK | |
| TripId | INT, FK → Trips | |
| Latitude | DECIMAL(9,6) | |
| Longitude | DECIMAL(9,6) | |
| AltitudeM | INT | |
| RecordedAt | DATETIME | |

**EmergencyContacts**
| Column | Type | Notes |
|---|---|---|
| ContactId | INT, PK | |
| UserId | INT, FK → Users | |
| Name | NVARCHAR(100) | |
| Relation | NVARCHAR(50) | |
| Phone | NVARCHAR(20) | |
| Email | NVARCHAR(150) | |

**SOSAlerts**
| Column | Type | Notes |
|---|---|---|
| AlertId | INT, PK | |
| UserId | INT, FK → Users | |
| TripId | INT, FK → Trips | |
| Latitude | DECIMAL(9,6) | |
| Longitude | DECIMAL(9,6) | |
| TriggeredAt | DATETIME | |
| Status | NVARCHAR(20) | Open/Resolved |

**WeatherData**
| Column | Type | Notes |
|---|---|---|
| WeatherId | INT, PK | |
| TripId | INT, FK → Trips | |
| TemperatureC | DECIMAL(4,1) | |
| Humidity | INT | |
| RainfallMm | DECIMAL(5,1) | |
| SnowfallCm | DECIMAL(5,1) | |
| WindSpeedKmh | DECIMAL(5,1) | |
| RiskLevel | NVARCHAR(10) | Low/Medium/High |
| FetchedAt | DATETIME | |

### ER Diagram (description)
- **Users 1 — N Trips** (a user plans many treks).
- **Users 1 — N EmergencyContacts**.
- **Trips 1 — N Locations** (GPS breadcrumb trail).
- **Trips 1 — N WeatherData** (periodic snapshots).
- **Users 1 — N SOSAlerts**, and **Trips 1 — N SOSAlerts** (an alert belongs to a user during a trip).

---

## 6. Suggested Folder Structure (ASP.NET Core MVC)
```
TrekWatchPro/
├── Controllers/
│   ├── AccountController.cs        // register, login, profile
│   ├── TripController.cs           // CRUD treks, history
│   ├── LocationController.cs       // GPS ingest + SignalR hub
│   ├── WeatherController.cs        // OpenWeatherMap proxy + risk calc
│   ├── SOSController.cs            // trigger + notify contacts
│   └── AdminController.cs          // users, treks, alerts, reports
├── Models/
│   ├── User.cs  Trip.cs  Location.cs
│   ├── EmergencyContact.cs  SOSAlert.cs  WeatherData.cs
├── ViewModels/
├── Services/
│   ├── WeatherService.cs  SafetyScoreService.cs
│   ├── EmailService.cs  SOSService.cs
├── Data/
│   ├── AppDbContext.cs
│   └── Migrations/
├── Hubs/  LocationHub.cs           // SignalR
├── Views/  (Account, Trip, Map, Weather, SOS, Admin, Shared)
├── wwwroot/  (css, js, lib/bootstrap)
├── SQL/  schema.sql  seed.sql
└── appsettings.json                // API keys, conn string
```

---

## 7. Safety Score (algorithm)
```
score = 100
  - windPenalty   (wind > 40 km/h  → -15,  > 25 → -8)
  - snowPenalty   (snowfall > 10cm → -12)
  - tempPenalty   (feels-like < -10°C → -10)
  - altitudePenalty (> 4500 m → -8)
  - contactBonus  (all contacts verified → +5)
risk = score >= 80 ? Low : score >= 60 ? Medium : High
```

---

## 8. Key API Integration (reference snippets)

**OpenWeatherMap (WeatherService.cs)**
```csharp
var url = $"https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&units=metric&appid={key}";
var w = await _http.GetFromJsonAsync<OwmResponse>(url);
```

**Google Maps (Map view)**
```javascript
const map = new google.maps.Map(el, { center: pos, zoom: 13, mapTypeId: 'terrain' });
navigator.geolocation.watchPosition(p => updateMarker(p.coords));
```

---

## 9. Future Enhancements
- Offline maps with cached tiles for no-signal zones.
- Wearable / smartwatch integration for heart-rate + fall detection.
- AI weather-window recommendations for safe summit timing.
- Satellite (Garmin inReach) fallback for SOS where cellular fails.
- Multi-language support and group-trek coordination.

---

*Prepared as an MCA final-year submission companion. The interactive prototype demonstrates all eleven functional requirements end-to-end.*
