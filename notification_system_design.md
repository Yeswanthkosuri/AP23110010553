# Notification System Design

## Overview
This document outlines the design of a notification system with priority inbox, filtering, and state management for viewed notifications.

## Stage 1 - Priority Inbox Algorithm

### Approach
The priority inbox algorithm fetches notifications and sorts them based on two key criteria:
1. **Priority Weight**: Placement > Result > Event
2. **Recency**: Newer timestamps are prioritized

### Implementation
1. Fetch notifications from the API
2. Assign weight scores to each notification type:
   - Placement: 3
   - Result: 2
   - Event: 1
3. Sort notifications first by weight (descending), then by timestamp (descending)
4. Select the top 10 notifications

### Efficiency
The algorithm uses a simple sort which is O(n log n) time complexity, which is efficient for the required use case.

## Stage 2 - Frontend Application

### Features
- Display all notifications
- Display priority notifications (top N)
- Filter by notification type (Event, Result, Placement)
- Track and distinguish new vs viewed notifications

### Tech Stack
- React (TypeScript)
- Material UI
- Custom Logging Middleware

## Logging Middleware
The logging middleware captures events with the following payload:
- stack: Call stack
- level: Log level (info, warn, error)
- package: Package/module name
- message: Log message
