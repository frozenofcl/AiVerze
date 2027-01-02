# AiVerze architecture

Start with [the application shell](../src/App.tsx) or [the standalone Academy](../src/academy/main.tsx). For the complete graph, open the [Mermaid source](architecture.mmd).

Solid arrows show direct dependencies. Dotted arrows show actions, navigation or network requests. Each node links to GitHub’s main branch. The file links below each diagram also work in local Markdown viewers that disable interactive nodes.

## Navigation and search

```mermaid
flowchart TD
    n_shell["Application shell<br/>App.tsx"]:::tone0
    n_nav["Navigation<br/>Navbar.tsx"]:::tone0
    n_hero["Catalog search<br/>DashboardHero.tsx"]:::tone0
    n_details["Entry details<br/>DetailModal.tsx"]:::tone0
    n_palette["Command palette<br/>DashboardCommandPalette.tsx"]:::tone0
    n_router["Routing<br/>router.ts"]:::tone5

  n_shell --> n_router
  n_shell --> n_nav
  n_shell --> n_hero
  n_shell --> n_details
  n_shell --> n_palette
  n_hero -.->|"Select entry"| n_details
  n_hero -.->|"Open search"| n_palette

  classDef tone0 fill:#dbeafe,stroke:#2563eb,stroke-width:1.5px,color:#172554
  classDef tone5 fill:#e0e7ff,stroke:#4f46e5,stroke-width:1.5px,color:#312e81

  click n_shell "https://github.com/frozenofcl/AiVerze/blob/main/src/App.tsx"
  click n_router "https://github.com/frozenofcl/AiVerze/blob/main/src/shared/lib/router.ts"
  click n_nav "https://github.com/frozenofcl/AiVerze/blob/main/src/shared/layout/Navbar.tsx"
  click n_hero "https://github.com/frozenofcl/AiVerze/blob/main/src/features/dashboard/DashboardHero.tsx"
  click n_details "https://github.com/frozenofcl/AiVerze/blob/main/src/features/catalog/DetailModal.tsx"
  click n_palette "https://github.com/frozenofcl/AiVerze/blob/main/src/features/dashboard/DashboardCommandPalette.tsx"
```

[Application shell](../src/App.tsx) · [Routing](../src/shared/lib/router.ts) · [Navigation](../src/shared/layout/Navbar.tsx) · [Catalog search](../src/features/dashboard/DashboardHero.tsx) · [Entry details](../src/features/catalog/DetailModal.tsx) · [Command palette](../src/features/dashboard/DashboardCommandPalette.tsx)

## Catalog and discovery

```mermaid
flowchart TD
    n_shell["Application shell<br/>App.tsx"]:::tone0
    n_labs["Ecosystems<br/>EcosystemsSection.tsx"]:::tone0
    n_deep["Lab details<br/>EcosystemDeepDive.tsx"]:::tone0
    n_frontier["Frontier showcase<br/>FrontierShowcase.tsx"]:::tone0
    n_rank["Leaderboards<br/>LeaderboardView.tsx"]:::tone0
    n_suite["Discovery tools<br/>FeaturesSuite.tsx"]:::tone0
    n_wizard["Wizard finder<br/>WizardFinder.tsx"]:::tone0
    n_pulse["Daily pulse<br/>DailyPulseSection.tsx"]:::tone4
    n_metrics["Dashboard analytics<br/>DashboardAnalyticsBento.tsx"]:::tone4

  n_shell --> n_labs
  n_labs --> n_deep
  n_shell --> n_frontier
  n_shell --> n_rank
  n_shell --> n_suite
  n_suite --> n_wizard
  n_shell --> n_pulse
  n_shell --> n_metrics

  classDef tone0 fill:#dbeafe,stroke:#2563eb,stroke-width:1.5px,color:#172554
  classDef tone4 fill:#ffe4e6,stroke:#e11d48,stroke-width:1.5px,color:#881337

  click n_shell "https://github.com/frozenofcl/AiVerze/blob/main/src/App.tsx"
  click n_labs "https://github.com/frozenofcl/AiVerze/blob/main/src/features/ecosystems/EcosystemsSection.tsx"
  click n_deep "https://github.com/frozenofcl/AiVerze/blob/main/src/features/ecosystems/EcosystemDeepDive.tsx"
  click n_frontier "https://github.com/frozenofcl/AiVerze/blob/main/src/features/dashboard/FrontierShowcase.tsx"
  click n_rank "https://github.com/frozenofcl/AiVerze/blob/main/src/features/leaderboard/LeaderboardView.tsx"
  click n_suite "https://github.com/frozenofcl/AiVerze/blob/main/src/features/discovery/FeaturesSuite.tsx"
  click n_wizard "https://github.com/frozenofcl/AiVerze/blob/main/src/features/discovery/WizardFinder.tsx"
  click n_pulse "https://github.com/frozenofcl/AiVerze/blob/main/src/features/dashboard/DailyPulseSection.tsx"
  click n_metrics "https://github.com/frozenofcl/AiVerze/blob/main/src/features/dashboard/DashboardAnalyticsBento.tsx"
```

[Application shell](../src/App.tsx) · [Ecosystems](../src/features/ecosystems/EcosystemsSection.tsx) · [Lab details](../src/features/ecosystems/EcosystemDeepDive.tsx) · [Frontier showcase](../src/features/dashboard/FrontierShowcase.tsx) · [Leaderboards](../src/features/leaderboard/LeaderboardView.tsx) · [Discovery tools](../src/features/discovery/FeaturesSuite.tsx) · [Wizard finder](../src/features/discovery/WizardFinder.tsx) · [Daily pulse](../src/features/dashboard/DailyPulseSection.tsx) · [Dashboard analytics](../src/features/dashboard/DashboardAnalyticsBento.tsx)

## Authentication and profiles

```mermaid
flowchart TD
    n_shell["Application shell<br/>App.tsx"]:::tone0
    n_nav["Navigation<br/>Navbar.tsx"]:::tone0
    n_provider["Session provider<br/>AuthProvider.tsx"]:::tone1
    n_auth["Authentication state<br/>AuthContext.ts"]:::tone1
    n_login["Sign-in modal<br/>AuthModal.tsx"]:::tone1
    n_menu["Profile menu<br/>UserProfileMenu.tsx"]:::tone1
    n_profile["User profile<br/>UserProfileView.tsx"]:::tone1
    n_welcome["Onboarding<br/>WelcomeOnboarding.tsx"]:::tone1
    n_prefs["Profile preferences<br/>onboarding.ts"]:::tone1
    n_deletion["Account deletion<br/>AccountDeletionModal.tsx"]:::tone1
    n_db["Supabase client<br/>supabase.ts"]:::tone5

  n_shell --> n_provider
  n_provider --> n_auth
  n_provider --> n_db
  n_shell --> n_login
  n_login --> n_auth
  n_login --> n_db
  n_nav --> n_menu
  n_menu --> n_deletion
  n_menu -.->|"View profile"| n_profile
  n_shell --> n_profile
  n_shell --> n_welcome
  n_profile --> n_prefs
  n_welcome --> n_prefs
  n_profile --> n_db

  classDef tone0 fill:#dbeafe,stroke:#2563eb,stroke-width:1.5px,color:#172554
  classDef tone1 fill:#fef3c7,stroke:#d97706,stroke-width:1.5px,color:#78350f
  classDef tone5 fill:#e0e7ff,stroke:#4f46e5,stroke-width:1.5px,color:#312e81

  click n_shell "https://github.com/frozenofcl/AiVerze/blob/main/src/App.tsx"
  click n_provider "https://github.com/frozenofcl/AiVerze/blob/main/src/features/account/AuthProvider.tsx"
  click n_auth "https://github.com/frozenofcl/AiVerze/blob/main/src/features/account/AuthContext.ts"
  click n_db "https://github.com/frozenofcl/AiVerze/blob/main/src/shared/lib/supabase.ts"
  click n_login "https://github.com/frozenofcl/AiVerze/blob/main/src/features/account/AuthModal.tsx"
  click n_nav "https://github.com/frozenofcl/AiVerze/blob/main/src/shared/layout/Navbar.tsx"
  click n_menu "https://github.com/frozenofcl/AiVerze/blob/main/src/features/account/UserProfileMenu.tsx"
  click n_deletion "https://github.com/frozenofcl/AiVerze/blob/main/src/features/account/AccountDeletionModal.tsx"
  click n_profile "https://github.com/frozenofcl/AiVerze/blob/main/src/features/account/UserProfileView.tsx"
  click n_welcome "https://github.com/frozenofcl/AiVerze/blob/main/src/features/account/WelcomeOnboarding.tsx"
  click n_prefs "https://github.com/frozenofcl/AiVerze/blob/main/src/features/account/onboarding.ts"
```

[Application shell](../src/App.tsx) · [Session provider](../src/features/account/AuthProvider.tsx) · [Authentication state](../src/features/account/AuthContext.ts) · [Supabase client](../src/shared/lib/supabase.ts) · [Sign-in modal](../src/features/account/AuthModal.tsx) · [Navigation](../src/shared/layout/Navbar.tsx) · [Profile menu](../src/features/account/UserProfileMenu.tsx) · [Account deletion](../src/features/account/AccountDeletionModal.tsx) · [User profile](../src/features/account/UserProfileView.tsx) · [Onboarding](../src/features/account/WelcomeOnboarding.tsx) · [Profile preferences](../src/features/account/onboarding.ts)

## Chat and speech

```mermaid
flowchart TD
    n_shell["Application shell<br/>App.tsx"]:::tone0
    n_vox["Vox chat<br/>ChatWidget.tsx"]:::tone2
    n_request["Chat request<br/>chatRequest.ts"]:::tone2
    n_api["Chat API<br/>chat.ts"]:::tone2
    n_history["Conversation storage<br/>chats.ts"]:::tone2
    n_speech["Speech preferences<br/>tts.ts"]:::tone2
    n_tutor["Academy tutor<br/>Tutor.tsx"]:::tone4
    n_db["Supabase client<br/>supabase.ts"]:::tone5

  n_shell --> n_vox
  n_vox --> n_speech
  n_vox --> n_history
  n_history --> n_db
  n_vox --> n_request
  n_tutor --> n_request
  n_request -.->|"POST /api/chat"| n_api

  classDef tone0 fill:#dbeafe,stroke:#2563eb,stroke-width:1.5px,color:#172554
  classDef tone2 fill:#ccfbf1,stroke:#0f766e,stroke-width:1.5px,color:#134e4a
  classDef tone4 fill:#ffe4e6,stroke:#e11d48,stroke-width:1.5px,color:#881337
  classDef tone5 fill:#e0e7ff,stroke:#4f46e5,stroke-width:1.5px,color:#312e81

  click n_shell "https://github.com/frozenofcl/AiVerze/blob/main/src/App.tsx"
  click n_vox "https://github.com/frozenofcl/AiVerze/blob/main/src/features/chat/ChatWidget.tsx"
  click n_speech "https://github.com/frozenofcl/AiVerze/blob/main/src/shared/lib/tts.ts"
  click n_history "https://github.com/frozenofcl/AiVerze/blob/main/src/features/chat/chats.ts"
  click n_db "https://github.com/frozenofcl/AiVerze/blob/main/src/shared/lib/supabase.ts"
  click n_request "https://github.com/frozenofcl/AiVerze/blob/main/src/features/chat/chatRequest.ts"
  click n_tutor "https://github.com/frozenofcl/AiVerze/blob/main/src/academy/Tutor.tsx"
  click n_api "https://github.com/frozenofcl/AiVerze/blob/main/api/chat.ts"
```

[Application shell](../src/App.tsx) · [Vox chat](../src/features/chat/ChatWidget.tsx) · [Speech preferences](../src/shared/lib/tts.ts) · [Conversation storage](../src/features/chat/chats.ts) · [Supabase client](../src/shared/lib/supabase.ts) · [Chat request](../src/features/chat/chatRequest.ts) · [Academy tutor](../src/academy/Tutor.tsx) · [Chat API](../api/chat.ts)

## Catalog operations

```mermaid
flowchart TD
    n_shell["Application shell<br/>App.tsx"]:::tone0
    n_history["Conversation storage<br/>chats.ts"]:::tone2
    n_admin["Admin dashboard<br/>AdminDashboard.tsx"]:::tone3
    n_tools["Directory tools<br/>AdminDirectorySection.tsx"]:::tone3
    n_modals["Admin dialogs<br/>AdminModals.tsx"]:::tone3
    n_queue["Review queue<br/>AdminReviewQueueSection.tsx"]:::tone3
    n_manage["Catalog administration<br/>adminCatalog.ts"]:::tone3
    n_audit["Audit log<br/>AdminAuditSection.tsx"]:::tone3
    n_db["Supabase client<br/>supabase.ts"]:::tone5
    n_theme["Theme state<br/>theme.tsx"]:::tone5

  n_shell --> n_admin
  n_admin --> n_manage
  n_admin --> n_queue
  n_admin --> n_tools
  n_admin --> n_modals
  n_admin --> n_audit
  n_admin -.->|"Manage chats"| n_history
  n_admin --> n_db
  n_queue --> n_theme
  n_modals --> n_theme
  n_tools --> n_theme

  classDef tone0 fill:#dbeafe,stroke:#2563eb,stroke-width:1.5px,color:#172554
  classDef tone2 fill:#ccfbf1,stroke:#0f766e,stroke-width:1.5px,color:#134e4a
  classDef tone3 fill:#dcfce7,stroke:#16a34a,stroke-width:1.5px,color:#14532d
  classDef tone5 fill:#e0e7ff,stroke:#4f46e5,stroke-width:1.5px,color:#312e81

  click n_shell "https://github.com/frozenofcl/AiVerze/blob/main/src/App.tsx"
  click n_admin "https://github.com/frozenofcl/AiVerze/blob/main/src/features/admin/AdminDashboard.tsx"
  click n_manage "https://github.com/frozenofcl/AiVerze/blob/main/src/features/admin/adminCatalog.ts"
  click n_queue "https://github.com/frozenofcl/AiVerze/blob/main/src/features/admin/AdminReviewQueueSection.tsx"
  click n_tools "https://github.com/frozenofcl/AiVerze/blob/main/src/features/admin/AdminDirectorySection.tsx"
  click n_modals "https://github.com/frozenofcl/AiVerze/blob/main/src/features/admin/AdminModals.tsx"
  click n_audit "https://github.com/frozenofcl/AiVerze/blob/main/src/features/admin/AdminAuditSection.tsx"
  click n_history "https://github.com/frozenofcl/AiVerze/blob/main/src/features/chat/chats.ts"
  click n_db "https://github.com/frozenofcl/AiVerze/blob/main/src/shared/lib/supabase.ts"
  click n_theme "https://github.com/frozenofcl/AiVerze/blob/main/src/shared/lib/theme.tsx"
```

[Application shell](../src/App.tsx) · [Admin dashboard](../src/features/admin/AdminDashboard.tsx) · [Catalog administration](../src/features/admin/adminCatalog.ts) · [Review queue](../src/features/admin/AdminReviewQueueSection.tsx) · [Directory tools](../src/features/admin/AdminDirectorySection.tsx) · [Admin dialogs](../src/features/admin/AdminModals.tsx) · [Audit log](../src/features/admin/AdminAuditSection.tsx) · [Conversation storage](../src/features/chat/chats.ts) · [Supabase client](../src/shared/lib/supabase.ts) · [Theme state](../src/shared/lib/theme.tsx)

## Learning

```mermaid
flowchart TD
    n_shell["Application shell<br/>App.tsx"]:::tone0
    n_learn["In-app lessons<br/>Learn.tsx"]:::tone4
    n_academy["Academy entry<br/>main.tsx"]:::tone4
    n_school["Academy shell<br/>AcademyApp.tsx"]:::tone4
    n_map["Curriculum map<br/>Map.tsx"]:::tone4
    n_topics["Academy content<br/>data.ts"]:::tone4
    n_tutor["Academy tutor<br/>Tutor.tsx"]:::tone4

  n_shell --> n_learn
  n_learn -.->|"Open Academy"| n_academy
  n_academy --> n_school
  n_school --> n_map
  n_school --> n_tutor
  n_learn --> n_tutor
  n_map --> n_topics
  n_school --> n_topics

  classDef tone0 fill:#dbeafe,stroke:#2563eb,stroke-width:1.5px,color:#172554
  classDef tone4 fill:#ffe4e6,stroke:#e11d48,stroke-width:1.5px,color:#881337

  click n_shell "https://github.com/frozenofcl/AiVerze/blob/main/src/App.tsx"
  click n_learn "https://github.com/frozenofcl/AiVerze/blob/main/src/features/learn/Learn.tsx"
  click n_academy "https://github.com/frozenofcl/AiVerze/blob/main/src/academy/main.tsx"
  click n_school "https://github.com/frozenofcl/AiVerze/blob/main/src/academy/AcademyApp.tsx"
  click n_map "https://github.com/frozenofcl/AiVerze/blob/main/src/academy/Map.tsx"
  click n_tutor "https://github.com/frozenofcl/AiVerze/blob/main/src/academy/Tutor.tsx"
  click n_topics "https://github.com/frozenofcl/AiVerze/blob/main/src/academy/data.ts"
```

[Application shell](../src/App.tsx) · [In-app lessons](../src/features/learn/Learn.tsx) · [Academy entry](../src/academy/main.tsx) · [Academy shell](../src/academy/AcademyApp.tsx) · [Curriculum map](../src/academy/Map.tsx) · [Academy tutor](../src/academy/Tutor.tsx) · [Academy content](../src/academy/data.ts)
