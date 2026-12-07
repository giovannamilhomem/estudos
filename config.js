// Configuração da sincronização (Supabase).
// Enquanto a chave estiver vazia, o app funciona em "modo local":
// tudo fica salvo só no aparelho em que você está usando.
// Cole a sua publishable key (sb_publishable_...) entre as aspas da segunda linha.
window.ESTUDOS_CONFIG = {
  supabaseUrl: "https://jcsdtvgtikqpctkspepc.supabase.co",
  supabaseKey: "sb_publishable_YWt3k0hr6GPQo4Fe2j1PAA_7M8Gf6x1",
  // Chave PÚBLICA dos lembretes push (pode ficar aqui; a privada fica só nos Secrets do Supabase)
  vapidPublica: "BCXq-KyfapPJV59U7PtzlruontMTMUz35yUjHTWEr-h9qnbdjaIk8DDmJxuT46AhObZahUiA8FcDzHNb48zgWzA"
};
