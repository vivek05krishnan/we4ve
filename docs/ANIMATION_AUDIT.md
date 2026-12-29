# Animation Audit

| Animation | Mechanism | Trigger | Status | Reduced Motion |
| --- | --- | --- | --- | --- |
| Vintage Mac gentle float | CSS `@keyframes computer-float` (`7.5s`) | Continuous idle | Preserved | Disabled |
| Mac 3D pointer tilt | Inline CSS vars `--tilt-x`/`--tilt-y` | `onPointerMove` (fine pointer) | Preserved | Disabled on touch/coarse |
| CRT startup wake | CSS `@keyframes startup-crt` (`0.86s`) | Mount (`booting` state) | Preserved | Skipped |
| Sleeping cat breathing | CSS `@keyframes cat-breathe` (`3.7s`) | Continuous idle | Preserved | Disabled |
| Cat curious / play / startled states | CSS keyframes + timers | Hover/focus, click/Enter, mouse hotspot, dblclick | Preserved & verified | Timers & motion simplified |
| CRT status message | CSS `@keyframes message-in` | After cat/mouse interaction | Preserved | Instant |
| Mac scroll parallax | Framer Motion `useScroll`/`useTransform` | Scroll | Preserved | Zeroed (`y: 0`) |
| Route transitions | Framer Motion `AnimatePresence mode="wait"` | Route change | Preserved | Instant |
| SeatCue popcorn burst & ice glint | CSS keyframes | Continuous on SeatCue stage | Preserved | Disabled |
| Approach step viewport indicator | Framer Motion `onViewportEnter` | Scroll | Preserved | Instant |

- All animations prefer GPU-composited `transform` and `opacity`.
- Timers are cleaned up on unmount (`useEffect` cleanup).
- Essential text is visible in SSR HTML before JavaScript executes (`initial={false}`).
