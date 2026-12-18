const install = document.querySelector('#install-app');
if (install) {
  let promptEvent;
  const help = document.querySelector('#install-help');
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) {
    install.hidden = true;
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
  });
  install.onclick = async () => {
    if (!promptEvent) {
      help.hidden = !help.hidden;
      install.setAttribute('aria-expanded', String(!help.hidden));
      return;
    }
    const offer = promptEvent;
    promptEvent = undefined;
    try {
      await offer.prompt();
      const choice = await offer.userChoice;
      if (choice.outcome === 'accepted') install.hidden = true;
    } catch {
      help.hidden = false;
      install.setAttribute('aria-expanded', 'true');
    }
  };
  window.addEventListener('appinstalled', () => {
    install.hidden = help.hidden = true;
  });
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {
    // Private browsing and some embedded browsers block service workers.
  });
}
