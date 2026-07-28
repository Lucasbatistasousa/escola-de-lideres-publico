'use client';

// TODO: trocar pelo número real no formato DDI+DDD+número, sem espaços ou símbolos
const NUMERO_WHATSAPP = '5534993370334';

export default function BotaoAjudaProfessor() {
  function abrirWhatsapp() {
    const mensagem = encodeURIComponent(
      'Olá! Preciso de ajuda com o sistema Escola de Líderes.'
    );
    window.open(`https://wa.me/${NUMERO_WHATSAPP}?text=${mensagem}`, '_blank');
  }

  return (
    <button
      onClick={abrirWhatsapp}
      aria-label="Ajuda via WhatsApp"
      className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition-transform hover:scale-105"
      style={{ backgroundColor: '#2D6A2D' }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="white"
        className="h-7 w-7"
      >
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.79.47 3.47 1.29 4.93L2 22l5.31-1.39a9.87 9.87 0 0 0 4.73 1.2h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m0 1.67c2.2 0 4.26.86 5.82 2.42a8.21 8.21 0 0 1 2.41 5.82c0 4.54-3.7 8.23-8.24 8.23a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.15.83.84-3.07-.2-.32a8.18 8.18 0 0 1-1.26-4.37c.01-4.55 3.71-8.24 8.27-8.24Z" />
      </svg>
    </button>
  );
}