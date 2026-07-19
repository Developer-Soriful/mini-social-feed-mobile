# Mini Social Feed App - React Native Client

An enterprise-grade, lightweight mobile client built with React Native and Expo, incorporating HSL tailored UI tokens, real-time push notification deep-linking, custom state hooks, and live debounced feed searching.

---

## Technical Stack & Architecture

### 1. Structure & Directories
The client is structured according to modular clean-architecture guidelines:
* **`src/app/`**: File-based routing powered by **Expo Router**.
  * `(auth)/`: Authentication flow (Login, Signup screens).
  * `(tabs)/`: Primary bottom tab navigation (Feed, Profile).
  * `post/[id].tsx`: Deep-linked post detail view screen.
* **`src/hooks/`**: Extracted Custom React hooks isolating business logic and side effects from UI layout.
* **`src/features/`**: Domain-specific feature components (e.g. `LoginScreen`).
* **`src/services/`**: API endpoints connector layer (`apiClient`, `feedService`, `notificationService`) and native native handlers (`fcmService`).
* **`src/providers/`**: Global Context providers (`AuthProvider`, `ThemeProvider` with HSL Hues).
* **`src/shared/components/ui/`**: Base UI kit elements (e.g. `Button`, `Card`, `Skeleton`, `Text`).

---

## Getting Started

### 1. Installation
Navigate to the mobile directory and install dependencies:
```bash
npm install
```

### 2. Environment Variables Configuration
Create a `.env` file in the root of the mobile folder:
```env
EXPO_PUBLIC_BASE_URL=https://apifeed.duckdns.org
```
> [!NOTE]
> Ensure this points to your active backend server or tunnel URL (e.g. Cloudflare Tunnel or Ngrok). Do not include a trailing slash.

### 3. Run the App

* **Start Metro Bundler**:
  ```bash
  npx expo start -c
  ```
* **Build and Run on Android Device / Emulator**:
  ```bash
  npx expo run:android
  ```

---

## Feature Architectures & Implementations

### ── 1. Firebase Cloud Messaging (FCM) & Deep Linking ──
* **Token Generation**: On sign-in or registration, the device asks for push permissions via `registerForPushNotificationsAsync()`. The hardware FCM token is retrieved and stored in MongoDB.
* **Unique Token Clean-up**: The backend database automatically invalidates the token from any other user profiles when assigned, ensuring push notifications target only the active user account on that device.
* **Redirection Response Listener**: Located in `src/app/_layout.tsx`, `Notifications.addNotificationResponseReceivedListener` parses the incoming notification payload. Clicking a system notification tray banner extracts the custom `postId` and pushes the app to the detail route:
  ```typescript
  router.push(`/post/${postId}`);
  ```

### ── 2. Real-Time Debounced Searching ──
* **Reactive Querying**: The search input triggers a debounced hook (`150ms` delay) to update the query filter.
* **Layout Transition**: Skeleton layout flashing is bypassed for filtering updates (keeping existing feed items active on-screen until search results arrive), providing a smooth, fast feed search UX like LinkedIn.
* **Focus Retention**: The search header is declared inline in the root return body of `index.tsx`, preventing component unmounting and avoiding keyboard focus loss.

### ── 3. Custom Hooks (Logic Isolation) ──
* **`useFeed(fetchNotificationsCount)`**: Manages post feed states, pagination, optimistic likes updates, editing, deleting, and searching filters.
* **`useNotifications()`**: Manages notifications tray states, polling loops (every 30s), reading, and deletes.

### ── 4. Error Boundary ──
* A class-based `ErrorBoundary` component wraps the entire app root. Any unhandled JavaScript runtime error is caught, logged (ready for Sentry integration via `componentDidCatch`), and displays a user-friendly fallback screen with a "Try Again" button instead of a blank crash screen.

### ── 5. Premium Theming & Modals ──
* Standard HSL color systems automatically adapt between Dark Mode and Light Mode.
* Features project-specific customized confirmation overlays for destructive actions (e.g. Sign-Out confirmation, delete actions) using standardized UI primitives.
