(function () {
  /**
   * Supabase Project Configuration
   *
   * Paste your Project URL and Anon Public Key from:
   * Supabase Dashboard -> Project Settings -> API
   */
  const SUPABASE_CONFIG = {
    url: "https://iudpuutgfgcwzccvtrkf.supabase.co",
    anonKey: "sb_publishable_LnW4zuX6FWTq_LSZBk40_w_QJy_WOcr",
  };

  function isConfigured(cfg) {
    if (!cfg || typeof cfg !== "object") return false;
    const url = String(cfg.url || "").trim();
    const anonKey = String(cfg.anonKey || "").trim();
    return (
      Boolean(url) &&
      Boolean(anonKey) &&
      !url.startsWith("YOUR_") &&
      !anonKey.startsWith("YOUR_") &&
      /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)
    );
  }

  /**
   * Official Faculty Email Domain Rules
   *
   * Consumer webmail addresses (Gmail, Yahoo, Outlook, etc.) are rejected for faculty accounts.
   */
  const FACULTY_CONFIG = {
    allowedDomains: ["iem.edu.in"],
    allowAcademicTlds: false,
    blockedPublicDomains: [
      "gmail.com",
      "yahoo.com",
      "yahoo.co.in",
      "outlook.com",
      "hotmail.com",
      "live.com",
      "icloud.com",
      "me.com",
      "proton.me",
      "protonmail.com",
      "aol.com",
    ],
  };

  window.IEDC_SUPABASE_CONFIG = SUPABASE_CONFIG;
  window.IEDC_IS_SUPABASE_CONFIGURED = isConfigured(SUPABASE_CONFIG);
  window.IEDC_FACULTY_CONFIG = FACULTY_CONFIG;
})();
