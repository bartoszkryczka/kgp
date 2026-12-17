// Uruchomienie aplikacji po wczytaniu strony.
window.addEventListener('DOMContentLoaded', () => {
  initApp().catch(async (e) => {

    const b = $('storageBanner'); b.textContent = 'Błąd uruchomienia aplikacji: ' + (e && e.message ? e.message : e); b.classList.remove('hidden');
  });
});
