# StreamHub UI - Frontend Documentation

This document provides a comprehensive overview of the architecture, services, components, and methods implemented in the StreamHub Frontend Angular application.

---

## 1. Core Services (`src/app/core/services/`)

### 1.1 `AuthService` (`auth.service.ts`)
Manages authentication states, user sessions, JWT tokens, and login/register procedures.
* **`login(credentials)`**: Authenticates user credentials via the backend gateway. Saves tokens to local storage and updates `currentUserSignal`.
* **`register(userData)`**: Registers a new user account.
* **`logout()`**: Sends a request to revoke the current session, clears tokens, and sets `isLoggingOut` to show the exit animation.
* **`refreshToken()`**: Exchanges the current refresh token for a new access token to keep the session alive.
* **`getAccessToken()` / `getRefreshToken()`**: Helper methods to read tokens from local storage.
* **`isTokenExpired(token)`**: Decodes the JWT token payload to verify its expiration timestamp.
* **`clearSession()`**: Resets all local states and local storage keys.

### 1.2 `NotificationService` (`notification.service.ts`)
Listens to real-time events from the Notification Microservice via Server-Sent Events (SSE).
* **`connectSse(username)`**: Opens an `EventSource` connection to the SSE stream at `/api/v1/notifications/stream/{username}`.
* **`disconnectSse()`**: Closes the active EventSource stream.
* **`loadNotifications(username)`**: Fetches history of notifications.
* **`markAsRead(notificationId)`**: Marks a single notification as read via API.
* **`markAllAsRead(username)`**: Marks all notification records for the user as read.
* **`latestReceived`**: A signal containing the most recently pushed notification to trigger popups (Toast).

### 1.3 `VideoService` (`video.service.ts`)
Interacts with the Video/Product Microservice to retrieve, upload, and update video items.
* **`getVideos()`**: Retrieves all videos.
* **`getVideoById(id)`**: Fetches a single video detail record.
* **`getRelatedVideos(category)`**: Fetches relevant videos in the same category.
* **`incrementViews(id)`**: Calls API to increment the view count of a video.
* **`likeVideo(id, username)`**: Records a video "like" event.
* **`uploadVideo(formData)`**: Performs a multipart form upload containing video files, thumbnails, title, description, and metadata.
* **`deleteVideo(id)`**: Removes a video from the platform.
* **`getCategories()`**: Fetches list of categories.

### 1.4 `CommentService` (`comment.service.ts`)
Manages comment creation, hierarchical responses, and deletions.
* **`getCommentsByVideoId(videoId)`**: Fetches hierarchical/flat comments for a specific video.
* **`addComment(commentData)`**: Adds a root comment.
* **`replyToComment(commentId, replyData)`**: Adds a nested reply referencing a parent comment ID.
* **`deleteComment(commentId)`**: Deletes a comment (marked as deleted or physically removed if uploader).

### 1.5 `FollowService` (`follow.service.ts`)
Allows users to subscribe/follow channel creators.
* **`followUser(targetUsername)`**: Subscribes to a channel creator.
* **`unfollowUser(targetUsername)`**: Unsubscribes from a channel creator.
* **`getFollowingList(username)`**: Retrieves the list of channels currently followed by a user.

### 1.6 `ThemeService` (`theme.service.ts`)
Toggles application theme between Dark Slate mode and Soft Light mode.
* **`toggleTheme()`**: Inverts `isDarkMode` state signal and appends/removes class `theme-light` or `theme-dark` to the body element.

---

## 2. Main Application Components (`src/app/features/`)

### 2.1 `VideoDetail` (`video-detail.ts`)
Handles the dual layout media player page (Cinema Layout for Long Videos, and Immersive Portrait Layout for Shorts).
* **`onShortsTimeUpdate(event)`**: Extracts current play head time to compute progress percentages (`shortsProgress`).
* **`togglePlayShorts()`**: Pauses/Plays the Shorts video element. Reads the actual `.paused` state of the browser video element to prevent state desync and shows a popup play/pause icon overlay.
* **`toggleMuteShorts()`**: Mutes/Unmutes the Shorts video element.
* **`onShortsVolumeChange(event)`**: Updates volume slider value and overrides video element volume, automatically synchronizing mute states.
* **`spawnFloatingHearts()`**: Generates 15 random animated SVG heart icons that drift upwards over the player card whenever a user clicks "Like".
* **`toggleShortsComments()`**: Slide-in/out animation toggle for the Shorts comment panel.
* **`toggleReplies(commentId)`**: Expands/collapses the child replies list of a parent comment.
* **`onAddComment()`**: Submits a comment text box value to the current active video thread.

### 2.2 `Home` (`home.ts`)
The primary storefront page.
* **`loadFeaturedContent()`**: Selects high-view and highly rated videos to present as home page banners.
* **`onCategoryFilter(category)`**: Filters home list feed on user selection.

### 2.3 `Trending` (`trending.ts`)
Presents viral videos categorized by overall daily views increase.
* **`loadTrendingSpotlights()`**: Gathers the top 3 highest-rated videos for spotlight slides.

---

## 3. UI Layout Interceptors & Core Configs

* **`AuthInterceptor` (`src/app/core/interceptors/auth.interceptor.ts`)**: Automatically appends the JWT bearer token into the `Authorization` header of all outbound gateway requests, handles `401 Unauthorized` token refreshes, and triggers automatic logout on token expiry.
