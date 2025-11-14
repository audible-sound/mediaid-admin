type NavigateFunction = (to: string, options?: { replace?: boolean }) => void;

let navigateRef: NavigateFunction | null = null;

export function setNavigate(navigate: NavigateFunction) {
  navigateRef = navigate;
}

/**
 * Navigate to a route programmatically
 * Falls back to window.location if navigate is not initialized
 */
export function navigate(to: string, options?: { replace?: boolean }) {
  if (navigateRef) {
    navigateRef(to, options);
  } else if (typeof window !== "undefined") {
    // Fallback to window.location if navigate is not available
    if (options?.replace) {
      window.location.replace(to);
    } else {
      window.location.href = to;
    }
  }
}

