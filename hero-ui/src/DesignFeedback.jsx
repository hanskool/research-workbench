import React, { useEffect, useState } from 'react';
import { Agentation } from 'agentation';

// Only imported in development or the explicit local feedback build.
// The local MCP server syncs feedback to Codex; no external webhook is configured.
export default function DesignFeedback() {
  const [portalContainer, setPortalContainer] = useState(null);

  useEffect(() => {
    // Radix traps focus inside open dialogs. Keep the annotation UI inside
    // that same boundary, including the Storybook's interactive dialog.
    const updateContainer = () => {
      const dialogs = document.querySelectorAll(
        '[data-slot="dialog-content"][data-state="open"]',
      );
      setPortalContainer(dialogs.length ? dialogs[dialogs.length - 1] : null);
    };
    updateContainer();
    const observer = new MutationObserver(updateContainer);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-state'],
    });
    return () => observer.disconnect();
  }, []);

  return (
    <Agentation
      appName="Research Workbench"
      endpoint={import.meta.env.VITE_AGENTATION_ENDPOINT ?? 'http://127.0.0.1:4747'}
      useHashLocation
      portalContainer={portalContainer}
    />
  );
}
