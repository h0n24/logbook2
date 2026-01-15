const textIconClasses: Record<string, string> = {
  attendance: "logbook-rework-sidemenu-attendance",
  mups: "logbook-rework-sidemenu-homework",
  schedule: "logbook-rework-sidemenu-schedule",
};

const educationIconClass = "logbook-rework-sidemenu-materials";
const sidemenuRetryDelayMs = 300;
const sidemenuMaxRetries = 10;

let sidemenuObserver: MutationObserver | null = null;

function applySidemenuClasses(sideNav: Element) {
  const icons = sideNav.querySelectorAll("mat-icon");

  icons.forEach((icon) => {
    const iconName = icon.getAttribute("data-mat-icon-name");
    if (iconName === "education") {
      icon.classList.add(educationIconClass);
    }

    const text = icon.textContent?.trim();
    if (!text) return;

    const className = textIconClasses[text];
    if (className) {
      icon.classList.add(className);
    }
  });
}

function attachSidemenuObserver(sideNav: Element) {
  if (sidemenuObserver) {
    sidemenuObserver.disconnect();
  }

  sidemenuObserver = new MutationObserver(() => {
    applySidemenuClasses(sideNav);
  });

  sidemenuObserver.observe(sideNav, { childList: true, subtree: true });
}

function startSidemenuSetup(attempt: number = 0) {
  const sideNav = document.querySelector("app-sidenav");

  if (!sideNav) {
    if (attempt < sidemenuMaxRetries) {
      setTimeout(() => startSidemenuSetup(attempt + 1), sidemenuRetryDelayMs);
    }
    return;
  }

  applySidemenuClasses(sideNav);
  attachSidemenuObserver(sideNav);
}

export function sidemenu() {
  setTimeout(() => startSidemenuSetup(), 200);
}
