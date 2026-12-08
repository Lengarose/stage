import { useSettingsText } from "@/hooks/useSettingsText";
import { useState, useEffect } from "react";
import { stageClient } from "@/api/stageClient";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Upload, Palette, Trash2, AlertTriangle, Lock, Eye, EyeOff, LogOut, Globe, Volume2, BookOpen, Bell, SlidersHorizontal, UserRound } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import NotificationSettings from "@/components/NotificationSettings";
import { useNavigate } from "react-router-dom";
import DiscordJoinCard from "@/components/community/DiscordJoinCard";
import LanguageFlagPicker from "@/components/settings/LanguageFlagPicker";
import { DISPLAY_LANGUAGES } from "@/lib/languages";
import SoundIconPicker from "@/components/settings/SoundIconPicker";
import GamerSettingsSection from "@/components/settings/GamerSettingsSection";
import AccountRoleUpgradeSection from "@/components/settings/AccountRoleUpgradeSection";
import TutorialPopup from "@/components/onboarding/TutorialPopup";
import { readAccountIntent } from "@/lib/accountIntent";
import {
  NOTIFICATION_SOUND_STORAGE_KEY,
  getSelectedNotificationSoundId,
} from "@/lib/notificationSound";
import {
  LIVE_DARK_BG_OPTIONS,
  LIVE_DARK_MAX_UPLOADS,
  LIVE_DARK_BLUR_MIN,
  LIVE_DARK_BLUR_MAX,
  LIVE_DARK_OVERLAY_MIN,
  LIVE_DARK_OVERLAY_MAX,
  addLiveDarkUpload,
  clearLiveDarkUpload,
  compressImageFileToDataUrl,
  filledUploadCount,
  getLiveDarkBgPreference,
  getLiveDarkBgPreviewSrc,
  getLiveDarkFx,
  getLiveDarkUploadSlots,
  replaceLiveDarkUpload,
  setLiveDarkBgPreference,
  setLiveDarkFx,
} from "@/lib/liveDarkBackground";
import { cn } from "@/lib/utils";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/use-toast";
import "./settingsDarkRed.css";
import "./settings.css";



const PRESET_THEMES = [
  {
    name: "Midnight",
    primary: "#00d4ff",
    gradient: "#0099ff",
    background: "#0f0f0f",
    text: "#ffffff",
    primaryText: "#ffffff",
    secondaryText: "#e0e0e0",
  },
  {
    name: "Ocean",
    primary: "#00b8d4",
    gradient: "#0088bb",
    background: "#0a1628",
    text: "#e0f7ff",
    primaryText: "#ffffff",
    secondaryText: "#b3e5fc",
  },
  {
    name: "Forest",
    primary: "#00c853",
    gradient: "#00aa47",
    background: "#1b3a1b",
    text: "#e8f5e9",
    primaryText: "#ffffff",
    secondaryText: "#c8e6c9",
  },
  {
    name: "Sunset",
    primary: "#ff6d00",
    gradient: "#ff9100",
    background: "#2c1810",
    text: "#ffe0b2",
    primaryText: "#ffffff",
    secondaryText: "#ffe0b2",
  },
  {
    name: "Purple",
    primary: "#d500f9",
    gradient: "#aa00ff",
    background: "#2a1a3a",
    text: "#f3e5f5",
    primaryText: "#ffffff",
    secondaryText: "#e1bee7",
  },
  {
    name: "Cyberpunk",
    primary: "#ff006e",
    gradient: "#ff1b6d",
    background: "#0a0e27",
    text: "#ffff00",
    primaryText: "#ffffff",
    secondaryText: "#ffff88",
  },
  {
    name: "Sakura",
    primary: "#ff1493",
    gradient: "#ff69b4",
    background: "#2a1a2a",
    text: "#ffe4f0",
    primaryText: "#ffffff",
    secondaryText: "#ffb3d9",
  },
  {
    name: "Gold",
    primary: "#ffd700",
    gradient: "#ffed4e",
    background: "#2a2410",
    text: "#fff8dc",
    primaryText: "#2c2410",
    secondaryText: "#ffe680",
  },
  {
    name: "Emerald",
    primary: "#1abc9c",
    gradient: "#16a085",
    background: "#0d2818",
    text: "#d5f4e6",
    primaryText: "#ffffff",
    secondaryText: "#a9e6d4",
  },
  {
    name: "Cosmic",
    primary: "#9d4edd",
    gradient: "#7209b7",
    background: "#1a0f2e",
    text: "#e0c3fc",
    primaryText: "#ffffff",
    secondaryText: "#c77dff",
  },
  {
    name: "Coral",
    primary: "#ff6b6b",
    gradient: "#ff8c8c",
    background: "#2a1515",
    text: "#ffe4e1",
    primaryText: "#ffffff",
    secondaryText: "#ffb3a7",
  },
  {
    name: "Slate",
    primary: "#b0bec5",
    gradient: "#90a4ae",
    background: "#1a1a1a",
    text: "#eceff1",
    primaryText: "#ffffff",
    secondaryText: "#cfd8dc",
  },
  {
    name: "Neon Green",
    primary: "#39ff14",
    gradient: "#80ff00",
    background: "#0a1a0a",
    text: "#ccffcc",
    primaryText: "#000000",
    secondaryText: "#99ff99",
  },
  {
    name: "Lavender",
    primary: "#b19cd9",
    gradient: "#d8bfd8",
    background: "#2a1a3a",
    text: "#f3e5fb",
    primaryText: "#ffffff",
    secondaryText: "#e6d5f0",
  },
  {
    name: "Terracotta",
    primary: "#cc5500",
    gradient: "#ff7f50",
    background: "#2a1a10",
    text: "#ffe4cc",
    primaryText: "#ffffff",
    secondaryText: "#ffbf99",
  },
];

const DEFAULT_TIMEZONE = "Europe/Brussels";

export default function Settings() {
  const st = useSettingsText();
  const [activeSection, setActiveSection] = useState("preferences");
  const { language, setLanguage: setContextLanguage, t } = useTranslation();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [localLanguage, setLocalLanguage] = useState(language);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [primaryColor, setPrimaryColor] = useState("#00d4ff");
  const [gradientColor, setGradientColor] = useState("#0099ff");
  const [backgroundImage, setBackgroundImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState(() => {
    const stored = localStorage.getItem("stage-theme");
    return ["theme-dark", "theme-red", "theme-video"].includes(stored) ? stored : "theme-dark";
  });
  const [customPrimaryColor, setCustomPrimaryColor] = useState("#00d4ff");
  const [customGradientColor, setCustomGradientColor] = useState("#0099ff");
  const [customBackgroundColor, setCustomBackgroundColor] = useState("#220e0e");
  const [customBackgroundOpacity, setCustomBackgroundOpacity] = useState(0.95);
  const [customTextColor, setCustomTextColor] = useState("#ffffff");
  const [customPrimaryTextColor, setCustomPrimaryTextColor] = useState("#ffffff");
  const [customSecondaryTextColor, setCustomSecondaryTextColor] = useState("#e0e0e0");
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [notificationSound, setNotificationSound] = useState(() => getSelectedNotificationSoundId());
  const [liveDarkBg, setLiveDarkBg] = useState(() => getLiveDarkBgPreference());
  const [liveDarkSlots, setLiveDarkSlots] = useState(() => getLiveDarkUploadSlots());
  const [liveDarkFx, setLiveDarkFxState] = useState(() => getLiveDarkFx());
  const [liveDarkUploading, setLiveDarkUploading] = useState(false);
  const [timezone, setTimezone] = useState(DEFAULT_TIMEZONE);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  useEffect(() => {
    async function loadUser() {
      const u = await stageClient.auth.me();
      setUser(u);
      const storedTheme = localStorage.getItem("stage-theme");
      const currentTheme = ["theme-dark", "theme-red", "theme-video"].includes(storedTheme)
        ? storedTheme
        : "theme-dark";
      setTheme(currentTheme);
      if (u.language) setLocalLanguage(u.language);
      setTimezone(u.timezone || DEFAULT_TIMEZONE);
      if (u.primaryColor) setPrimaryColor(u.primaryColor);
      if (u.gradientColor) setGradientColor(u.gradientColor);
      if (u.backgroundImage) setBackgroundImage(u.backgroundImage);
      if (u.customPrimaryColor) setCustomPrimaryColor(u.customPrimaryColor);
      if (u.customGradientColor) setCustomGradientColor(u.customGradientColor);
      if (u.customBackgroundColor) setCustomBackgroundColor(u.customBackgroundColor);
      if (u.customBackgroundOpacity) setCustomBackgroundOpacity(u.customBackgroundOpacity);
      if (u.customTextColor) setCustomTextColor(u.customTextColor);
      if (u.customPrimaryTextColor) setCustomPrimaryTextColor(u.customPrimaryTextColor);
      if (u.customSecondaryTextColor) setCustomSecondaryTextColor(u.customSecondaryTextColor);
      
      // Apply custom theme if it's selected
      if (currentTheme === "theme-custom") {
        applyCustomTheme(u.customPrimaryColor || "#00d4ff", u.customGradientColor || "#0099ff", u.customBackgroundColor || "#220e0e", u.customBackgroundOpacity || 0.95, u.customTextColor || "#ffffff", u.customPrimaryTextColor || "#ffffff", u.customSecondaryTextColor || "#e0e0e0");
      }
    }
    loadUser();
  }, []);

  useEffect(() => {
    if (theme === "theme-custom") {
      applyCustomTheme(customPrimaryColor, customGradientColor, customBackgroundColor, customBackgroundOpacity, customTextColor, customPrimaryTextColor, customSecondaryTextColor);
    }
  }, [theme, customPrimaryColor, customGradientColor, customBackgroundColor, customBackgroundOpacity, customTextColor, customPrimaryTextColor, customSecondaryTextColor, backgroundImage]);

  async function handleConfirmDeleteAccount() {
    if (deleteConfirm !== "DELETE" || deleting) return;
    setDeleting(true);
    try {
      await stageClient.functions.invoke("deleteAccount", {});
      setDeleteDialogOpen(false);
      setDeleteConfirm("");
      await stageClient.auth.logout("/");
    } catch (err) {
      const msg = err?.message || err?.data?.error || "Could not delete your account. Please try again.";
      toast({ title: st("Delete failed"), description: st(String(msg)), variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  }

  async function handleLiveDarkUpload(e, forcedIndex = null) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({
        title: t("settingsPage.stgLiveDarkUploadInvalid"),
        variant: "destructive",
      });
      return;
    }
    setLiveDarkUploading(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      let result;
      if (forcedIndex != null) {
        result = replaceLiveDarkUpload(forcedIndex, dataUrl);
      } else if (filledUploadCount(liveDarkSlots) >= LIVE_DARK_MAX_UPLOADS) {
        toast({
          title: t("settingsPage.stgLiveDarkUploadFullTitle"),
          description: t("settingsPage.stgLiveDarkUploadFullDesc"),
          variant: "destructive",
        });
        return;
      } else {
        result = addLiveDarkUpload(dataUrl);
      }
      if (!result.ok) {
        toast({
          title: t("settingsPage.stgLiveDarkUploadFullTitle"),
          description: t("settingsPage.stgLiveDarkUploadFullDesc"),
          variant: "destructive",
        });
        return;
      }
      const slots = getLiveDarkUploadSlots();
      setLiveDarkSlots(slots);
      const idx = result.index ?? forcedIndex;
      if (idx != null && idx >= 0) {
        const next = setLiveDarkBgPreference(`custom-${idx}`);
        setLiveDarkBg(next);
      }
    } catch (err) {
      console.error(err);
      toast({
        title: t("settingsPage.stgLiveDarkUploadFailed"),
        variant: "destructive",
      });
    } finally {
      setLiveDarkUploading(false);
    }
  }

  function handleLiveDarkClear(index) {
    clearLiveDarkUpload(index);
    setLiveDarkSlots(getLiveDarkUploadSlots());
    setLiveDarkBg(getLiveDarkBgPreference());
  }

  function handleLiveDarkFxChange(patch) {
    const next = setLiveDarkFx(patch);
    setLiveDarkFxState(next);
  }

  async function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    const { file_url } = await stageClient.integrations.Core.UploadFile({ file });
    setBackgroundImage(file_url);
    setLoading(false);
  }

  async function handleSave() {
    setLoading(true);
    try {
      localStorage.setItem(NOTIFICATION_SOUND_STORAGE_KEY, notificationSound);
      localStorage.setItem("language", localLanguage);
      localStorage.setItem("stage-theme", theme);

      await stageClient.auth.updateLanguage(localLanguage);
      await stageClient.auth.updateMe({
        customPrimaryColor,
        customGradientColor,
        customBackgroundColor,
        customBackgroundOpacity,
        customTextColor,
        customPrimaryTextColor,
        customSecondaryTextColor,
        backgroundImage,
      });
    } catch (err) {
      console.error("Failed to save settings:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleChangePassword() {
    setPasswordMessage("");
    if (newPassword !== confirmPassword) {
      setPasswordMessage("Passwords do not match");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordMessage("Password must be at least 8 characters");
      return;
    }
    
    setPasswordLoading(true);
    try {
      await stageClient.functions.invoke("changePassword", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setPasswordMessage("✅ Password changed successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setShowPasswordForm(false), 1500);
    } catch (err) {
      setPasswordMessage("❌ " + (err.message || "Failed to change password"));
    }
    setPasswordLoading(false);
  }
  
  function applyCustomTheme(primary, gradient, bg, opacity, textColor, primaryTextColor, secondaryTextColor) {
    const root = document.documentElement;
    root.style.setProperty("--primary", `${hexToHsl(primary)}`);
    root.style.setProperty("--accent", `${hexToHsl(gradient)}`);
    root.style.setProperty("--background", `${hexToHsl(bg)}`);
    root.style.setProperty("--card", `${hexToHsl(adjustHsl(hexToHsl(bg), 5))}`);
    root.style.setProperty("--sidebar-background", `${hexToHsl(bg)}`);
    root.style.setProperty("--foreground", `${hexToHsl(textColor)}`);
    root.style.setProperty("--primary-foreground", `${hexToHsl(primaryTextColor)}`);
    root.style.setProperty("--secondary-foreground", `${hexToHsl(secondaryTextColor)}`);
    
    // Apply background image if exists
    if (backgroundImage) {
      applyBackgroundImageStyle(backgroundImage);
    } else {
      const rgb = hexToRgb(bg);
      document.body.style.backgroundColor = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${opacity})`;
    }
  }
  
  function applyBackgroundImageStyle(imageUrl) {
    const bodyBg = document.querySelector('body');
    if (!bodyBg) return;
    
    const rgb = hexToRgb(customBackgroundColor);
    
    // Create or update background container
    let bgContainer = document.querySelector('[data-custom-bg]');
    if (!bgContainer) {
      bgContainer = document.createElement('div');
      bgContainer.setAttribute('data-custom-bg', 'true');
      document.body.insertBefore(bgContainer, document.body.firstChild);
    }
    
    // Add animation styles if not already in document
    if (!document.querySelector('style[data-custom-bg-animation]')) {
      const style = document.createElement('style');
      style.setAttribute('data-custom-bg-animation', 'true');
      style.innerHTML = `
        @keyframes dressingRoomPan {
          0%   { transform: scale(1.15) translate(-4%, 0%) rotate(-0.5deg); }
          25%  { transform: scale(1.18) translate(0%, -2%) rotate(0deg); }
          50%  { transform: scale(1.15) translate(4%, 1%) rotate(0.5deg); }
          75%  { transform: scale(1.18) translate(1%, -1%) rotate(0deg); }
          100% { transform: scale(1.15) translate(-4%, 0%) rotate(-0.5deg); }
        }
      `;
      document.head.appendChild(style);
    }
    
    bgContainer.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 0;
      background-image: url('${imageUrl}');
      background-size: cover;
      background-position: center;
      filter: blur(3px);
      animation: dressingRoomPan 20s ease-in-out infinite;
    `;
    
    // Add background color overlay + gradients
    bgContainer.innerHTML = `
      <div style="position: absolute; inset: 0; background: rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${customBackgroundOpacity});"></div>
      <div style="position: absolute; inset: 0; background: linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.2) 40%, rgba(0,0,0,0.1) 100%);"></div>
      <div style="position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, transparent 25%);"></div>
      <div style="position: absolute; inset: 0; background: radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.6) 100%);"></div>
    `;
    
    document.body.style.backgroundColor = 'transparent';
  }
  
  function adjustHsl(hslString, lightnessDelta) {
    const [h, s, l] = hslString.match(/\d+/g);
    const newL = Math.min(100, Math.max(0, parseInt(l) + lightnessDelta));
    return `${h} ${s}% ${newL}%`;
  }

  function hexToRgb(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return { r, g, b };
  }

  function hexToHsl(hex) {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;
    
    if (max === min) {
      h = s = 0;
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
        case g: h = ((b - r) / d + 2) / 6; break;
        case b: h = ((r - g) / d + 4) / 6; break;
      }
    }
    
    const hue = Math.round(h * 360);
    const sat = Math.round(s * 100);
    const light = Math.round(l * 100);
    return `${hue} ${sat}% ${light}%`;
  }

  return (
    <main className="stage-settings settings-page">
      <div className="settings-container">
        <header className="settings-header">
          <p className="settings-eyebrow">STAGE / {st("Your preferences")}</p>
          <h1>{t("settingsPage.title")}<span className="settings-title-square" aria-hidden="true" /></h1>
          <p>{t("settingsPage.subtitle")}</p>
        </header>

        <div className="settings-workspace">
          <nav className="settings-nav" aria-label={st("Settings sections")}>
            {[
              { id: "preferences", label: st("Preferences"), icon: SlidersHorizontal },
              { id: "notifications", label: st("Notifications & sound"), icon: Bell },
              { id: "account", label: st("Account & security"), icon: UserRound },
              { id: "help", label: st("Help & community"), icon: BookOpen },
            ].map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" aria-controls={`settings-${id}`} aria-current={activeSection === id ? "page" : undefined} onClick={() => setActiveSection(id)}>
                <Icon size={17} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
          <div className="settings-content">
            <div id="settings-preferences" hidden={activeSection !== "preferences"} className="settings-panel">
        <GamerSettingsSection
          title={t("settingsPage.languageTitle")}
          description={t("settingsPage.languageDescription")}
          icon={Globe}
        >
          <LanguageFlagPicker value={localLanguage} onChange={(val) => { setLocalLanguage(val); setContextLanguage(val); }} />
          {DISPLAY_LANGUAGES.some((lang) => !lang.enabled) ? (
            <p className="text-[10px] text-white/35 mt-3">{t("settingsPage.languageComingSoon")}</p>
          ) : null}
          <div className="mt-5 space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.22em] text-white/45">{st("Timezone")}</label>
            <div className="h-11 flex items-center rounded-md border border-white/10 bg-black/25 px-3 text-sm text-white">
              {timezone || DEFAULT_TIMEZONE}
            </div>
            <p className="text-[11px] text-white/40">{st("Set automatically from your login location. Match kickoffs use this zone.")}</p>
          </div>
        </GamerSettingsSection>

        {/* Custom Theme */}
        {theme === "theme-custom" && (
        <div className="space-y-3">
          <div className="w-full flex items-center gap-3 p-4 rounded-lg border border-border bg-secondary">
            <Palette className="w-5 h-5 text-primary shrink-0" />
            <div>
              <h3 className="text-sm leading-relaxed font-bold text-foreground">{t("settingsPage.stgCustomTheme")}</h3>
              <p className="text-xs text-muted-foreground">{t("settingsPage.stgCustomThemeDesc")}</p>
            </div>
          </div>
          
          {/* Preset Themes */}
          <div className="space-y-2 p-4 rounded-lg bg-secondary border border-border">
            <p className="text-sm font-medium text-foreground mb-3">{t("settingsPage.stgPresetThemes")}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PRESET_THEMES.map((preset) => (
                <button
                  key={st(preset.name)}
                  onClick={() => {
                    setCustomPrimaryColor(preset.primary);
                    setCustomGradientColor(preset.gradient);
                    setCustomBackgroundColor(preset.background);
                    setCustomTextColor(preset.text);
                    setCustomPrimaryTextColor(preset.primaryText);
                    setCustomSecondaryTextColor(preset.secondaryText);
                  }}
                  className="flex items-center gap-2 p-2 rounded-lg border border-border hover:border-primary/50 transition-colors text-left"
                >
                  <div className="flex gap-1 shrink-0">
                    <div className="w-3 h-3 rounded" style={{ backgroundColor: preset.primary }} />
                    <div className="w-3 h-3 rounded" style={{ backgroundColor: preset.gradient }} />
                  </div>
                  <span className="text-xs font-medium text-foreground">{st(preset.name)}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Colors */}
          <div className="space-y-4 p-4 rounded-lg bg-secondary border border-border">
            <div className="space-y-4 p-4 rounded-lg bg-secondary border border-border">
              {/* Primary Color */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">{t("settingsPage.stgPrimaryColor")}</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={customPrimaryColor}
                    onChange={(e) => setCustomPrimaryColor(e.target.value)}
                    className="w-12 h-10 rounded-lg cursor-pointer border border-border"
                  />
                  <span className="text-sm text-muted-foreground">{customPrimaryColor}</span>
                </div>
              </div>

              {/* Gradient Color */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">{t("settingsPage.stgGradientColor")}</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={customGradientColor}
                    onChange={(e) => setCustomGradientColor(e.target.value)}
                    className="w-12 h-10 rounded-lg cursor-pointer border border-border"
                  />
                  <span className="text-sm text-muted-foreground">{customGradientColor}</span>
                </div>
              </div>

              {/* Background Color */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">{t("settingsPage.stgBackgroundColor")}</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={customBackgroundColor}
                    onChange={(e) => setCustomBackgroundColor(e.target.value)}
                    className="w-12 h-10 rounded-lg cursor-pointer border border-border"
                  />
                  <span className="text-sm text-muted-foreground">{customBackgroundColor}</span>
                </div>
              </div>

              {/* Background Opacity */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">{t("settingsPage.stgBackgroundOpacity")}: {(customBackgroundOpacity * 100).toFixed(0)}%</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={customBackgroundOpacity}
                  onChange={(e) => setCustomBackgroundOpacity(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              {/* Text Color */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">{t("settingsPage.stgTextColor")}</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={customTextColor}
                    onChange={(e) => setCustomTextColor(e.target.value)}
                    className="w-12 h-10 rounded-lg cursor-pointer border border-border"
                  />
                  <span className="text-sm text-muted-foreground">{customTextColor}</span>
                </div>
              </div>

              {/* Primary Text Color */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">{t("settingsPage.stgPrimaryTextColor")}</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={customPrimaryTextColor}
                    onChange={(e) => setCustomPrimaryTextColor(e.target.value)}
                    className="w-12 h-10 rounded-lg cursor-pointer border border-border"
                  />
                  <span className="text-sm text-muted-foreground">{customPrimaryTextColor}</span>
                </div>
              </div>

              {/* Secondary Text Color */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">{t("settingsPage.stgSecondaryTextColor")}</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={customSecondaryTextColor}
                    onChange={(e) => setCustomSecondaryTextColor(e.target.value)}
                    className="w-12 h-10 rounded-lg cursor-pointer border border-border"
                  />
                  <span className="text-sm text-muted-foreground">{customSecondaryTextColor}</span>
                </div>
              </div>

              {/* Background Image */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">{t("settingsPage.stgBackgroundImage")}</label>
                <label className="flex items-center gap-3 px-4 py-3 rounded-lg border border-dashed border-border hover:border-primary/50 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {backgroundImage ? t("settingsPage.stgChangeBackground") : t("settingsPage.stgUploadBackground")}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={loading}
                    className="sr-only"
                  />
                </label>
                {backgroundImage && (
                  <p className="text-xs text-muted-foreground mt-2">{t("settingsPage.stgBackgroundUploaded")}</p>
                )}
              </div>
            </div>
          </div>
        </div>
        )}

        {/* App Theme */}
        <div className="space-y-3">
          <div>
            <h3 className="text-lg leading-relaxed font-bold text-foreground">{t("settingsPage.stgAppTheme")}</h3>
            <p className="text-sm text-muted-foreground">{t("settingsPage.stgAppThemeDesc")}</p>
          </div>
          <Select value={theme} onValueChange={(val) => {
            localStorage.setItem("stage-theme", val);
            setTheme(val);
            window.location.reload();
          }}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="theme-dark">{st("Dark Blue")}</SelectItem>
              <SelectItem value="theme-red">{st("Dark Red")}</SelectItem>
              {/* Dark Purple is temporarily hidden; its implementation is retained. */}
              <SelectItem value="theme-video">{t("settingsPage.stgThemeLiveDark")}</SelectItem>
              {/* Custom theme is temporarily hidden; its editor is retained. */}
            </SelectContent>
          </Select>

          {theme === "theme-video" && (
            <div className="space-y-4 pt-1">
              <div>
                <p className="text-sm font-medium text-foreground">{t("settingsPage.stgLiveDarkBgTitle")}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{t("settingsPage.stgLiveDarkBgDesc")}</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {LIVE_DARK_BG_OPTIONS.map((opt) => {
                  const selected = liveDarkBg === opt.id;
                  const preview = getLiveDarkBgPreviewSrc(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        const next = setLiveDarkBgPreference(opt.id);
                        setLiveDarkBg(next);
                      }}
                      className={cn(
                        "group relative overflow-hidden rounded-xl border text-left transition-all",
                        selected
                          ? "border-primary ring-2 ring-primary/40"
                          : "border-border hover:border-primary/40"
                      )}
                    >
                      <div
                        className="aspect-[4/3] bg-cover bg-center"
                        style={{ backgroundImage: `url(${preview})` }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                      <div className="absolute bottom-0 left-0 right-0 p-2">
                        <p className="text-[11px] font-semibold text-white leading-tight">
                          {t(`settingsPage.${opt.labelKey}`)}
                        </p>
                        {opt.id === "daily" && (
                          <p className="text-[10px] text-white/70 mt-0.5 leading-tight">
                            {t("settingsPage.stgLiveDarkBgDailyDesc")}
                          </p>
                        )}
                      </div>
                      {selected && (
                        <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_rgba(0,212,255,0.8)]" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-foreground">{t("settingsPage.stgLiveDarkUploadsTitle")}</p>
                    <p className="text-xs text-muted-foreground">
                      {t("settingsPage.stgLiveDarkUploadsDesc", {
                        count: filledUploadCount(liveDarkSlots),
                        max: LIVE_DARK_MAX_UPLOADS,
                      })}
                    </p>
                  </div>
                  <label
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-1.5 text-xs font-medium cursor-pointer hover:border-primary/50 transition-colors",
                      (liveDarkUploading || filledUploadCount(liveDarkSlots) >= LIVE_DARK_MAX_UPLOADS) &&
                        "opacity-50 pointer-events-none"
                    )}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {liveDarkUploading ? t("settingsPage.stgLiveDarkUploading") : t("settingsPage.stgLiveDarkUploadAdd")}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={liveDarkUploading || filledUploadCount(liveDarkSlots) >= LIVE_DARK_MAX_UPLOADS}
                      onChange={(e) => handleLiveDarkUpload(e)}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {liveDarkSlots.map((src, index) => {
                    const selected = liveDarkBg === `custom-${index}`;
                    return (
                      <div
                        key={`slot-${index}`}
                        className={cn(
                          "relative overflow-hidden rounded-xl border aspect-[4/3]",
                          selected ? "border-primary ring-2 ring-primary/40" : "border-border"
                        )}
                      >
                        {src ? (
                          <>
                            <button
                              type="button"
                              className="absolute inset-0 bg-cover bg-center"
                              style={{ backgroundImage: `url(${src})` }}
                              onClick={() => {
                                const next = setLiveDarkBgPreference(`custom-${index}`);
                                setLiveDarkBg(next);
                              }}
                              aria-label={t("settingsPage.stgLiveDarkUseCustom")}
                            />
                            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 p-1.5 bg-gradient-to-t from-black/85 to-transparent">
                              <span className="text-[10px] font-semibold text-white">
                                {t("settingsPage.stgLiveDarkCustomSlot", { n: index + 1 })}
                              </span>
                              <div className="flex items-center gap-1">
                                <label className="cursor-pointer rounded bg-white/15 hover:bg-white/25 p-1">
                                  <Upload className="w-3 h-3 text-white" />
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="sr-only"
                                    disabled={liveDarkUploading}
                                    onChange={(e) => handleLiveDarkUpload(e, index)}
                                  />
                                </label>
                                <button
                                  type="button"
                                  className="rounded bg-white/15 hover:bg-red-500/80 p-1"
                                  onClick={() => handleLiveDarkClear(index)}
                                  aria-label={t("settingsPage.stgLiveDarkRemoveCustom")}
                                >
                                  <Trash2 className="w-3 h-3 text-white" />
                                </button>
                              </div>
                            </div>
                            {selected && (
                              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_rgba(0,212,255,0.8)]" />
                            )}
                          </>
                        ) : (
                          <label className="absolute inset-0 flex flex-col items-center justify-center gap-1 cursor-pointer bg-secondary/40 hover:bg-secondary/70 transition-colors">
                            <Upload className="w-4 h-4 text-muted-foreground" />
                            <span className="text-[10px] text-muted-foreground px-2 text-center">
                              {t("settingsPage.stgLiveDarkSlotEmpty", { n: index + 1 })}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              disabled={liveDarkUploading}
                              onChange={(e) => handleLiveDarkUpload(e, index)}
                            />
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>
                {filledUploadCount(liveDarkSlots) >= LIVE_DARK_MAX_UPLOADS && (
                  <p className="text-[11px] text-muted-foreground">
                    {t("settingsPage.stgLiveDarkUploadFullDesc")}
                  </p>
                )}
              </div>

              <div className="space-y-3 rounded-xl border border-border bg-secondary/30 p-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="live-dark-blur" className="text-xs font-medium text-foreground">
                      {t("settingsPage.stgLiveDarkBlur")}
                    </label>
                    <span className="text-[11px] tabular-nums text-muted-foreground">
                      {Math.round(liveDarkFx.blur)}{st("px")}</span>
                  </div>
                  <input
                    id="live-dark-blur"
                    type="range"
                    min={LIVE_DARK_BLUR_MIN}
                    max={LIVE_DARK_BLUR_MAX}
                    step={0.5}
                    value={liveDarkFx.blur}
                    onChange={(e) => handleLiveDarkFxChange({ blur: Number(e.target.value) })}
                    className="w-full accent-primary"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="live-dark-overlay" className="text-xs font-medium text-foreground">
                      {t("settingsPage.stgLiveDarkOverlay")}
                    </label>
                    <span className="text-[11px] tabular-nums text-muted-foreground">
                      {Math.round(liveDarkFx.overlay * 100)}%
                    </span>
                  </div>
                  <input
                    id="live-dark-overlay"
                    type="range"
                    min={LIVE_DARK_OVERLAY_MIN}
                    max={LIVE_DARK_OVERLAY_MAX}
                    step={0.01}
                    value={liveDarkFx.overlay}
                    onChange={(e) => handleLiveDarkFxChange({ overlay: Number(e.target.value) })}
                    className="w-full accent-primary"
                  />
                </div>
              </div>
            </div>
          )}
        </div>




            </div>
            <div id="settings-notifications" hidden={activeSection !== "notifications"} className="settings-panel">
        {/* Notification Settings */}
        <div className="space-y-3">
          <NotificationSettings />
        </div>

        <GamerSettingsSection title={t("settingsPage.notificationSoundTitle")} description={t("settingsPage.notificationSoundDesc")} icon={Volume2}>
          <SoundIconPicker value={notificationSound} onChange={setNotificationSound} />
        </GamerSettingsSection>


            </div>
            <div id="settings-account" hidden={activeSection !== "account"} className="settings-panel">
        <AccountRoleUpgradeSection />

        {/* Account Security */}
        <div className="space-y-3">
          <div>
            <h3 className="text-lg leading-relaxed font-bold text-foreground flex items-center gap-2">
              <Lock className="w-5 h-5 text-primary" /> {t("settingsPage.stgAccountSecurity")}
            </h3>
            <p className="text-sm text-muted-foreground">{t("settingsPage.stgAccountSecurityDesc")}</p>
          </div>
          
          {!showPasswordForm ? (
            <Button
              variant="outline"
              onClick={() => setShowPasswordForm(true)}
              className="w-full border-primary/30 text-primary hover:bg-primary/5"
            >
              <Lock className="w-4 h-4 mr-2" /> {t("settingsPage.stgChangePassword")}
            </Button>
          ) : (
            <div className="space-y-3 p-4 rounded-lg bg-secondary border border-border">
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground uppercase">{t("settingsPage.stgCurrentPassword")}</label>
                <div className="relative">
                  <Input
                    type={showCurrentPass ? "text" : "password"}
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    placeholder={t("settingsPage.stgEnterCurrentPassword")}
                    className="bg-background border-border pr-10"
                  />
                  <button
                    type="button"
                    aria-label={st(showCurrentPass ? "Hide password" : "Show password")}
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground uppercase">{t("settingsPage.stgNewPassword")}</label>
                <div className="relative">
                  <Input
                    type={showNewPass ? "text" : "password"}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder={t("settingsPage.stgEnterNewPassword")}
                    className="bg-background border-border pr-10"
                  />
                  <button
                    type="button"
                    aria-label={st(showNewPass ? "Hide password" : "Show password")}
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground uppercase">{t("settingsPage.stgConfirmPassword")}</label>
                <div className="relative">
                  <Input
                    type={showConfirmPass ? "text" : "password"}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder={t("settingsPage.stgConfirmNewPassword")}
                    className="bg-background border-border pr-10"
                  />
                  <button
                    type="button"
                    aria-label={st(showConfirmPass ? "Hide password" : "Show password")}
                    onClick={() => setShowConfirmPass(!showConfirmPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {passwordMessage && (
                <p className={`text-xs font-semibold ${passwordMessage.startsWith("✅") ? "text-success" : "text-destructive"}`}>
                  {passwordMessage.startsWith("❌ ") ? "❌ " + st(passwordMessage.slice(2)) : st(passwordMessage)}
                </p>
              )}

              <div className="flex gap-2">
                <Button
                  onClick={handleChangePassword}
                  disabled={passwordLoading || !currentPassword || !newPassword || !confirmPassword}
                  className="flex-1"
                >
                  {passwordLoading ? t("settingsPage.stgUpdating") : t("settingsPage.stgUpdatePassword")}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowPasswordForm(false);
                    setCurrentPassword("");
                    setNewPassword("");
                    setConfirmPassword("");
                    setPasswordMessage("");
                  }}
                  className="flex-1"
                >
                  {t("commonPages.cancel")}
                </Button>
              </div>
            </div>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => stageClient.auth.logout("/")}
          className="w-full border-warning/40 text-warning hover:bg-warning/10"
        >
          <LogOut className="w-4 h-4 mr-2" /> {t("settingsPage.stgSignOut")}
        </Button>

        {/* Danger Zone */}
        <div className="space-y-3 pt-4 border-t border-destructive/20">
          <div>
            <h3 className="text-lg font-bold text-destructive flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" /> {t("settingsPage.stgDangerZone")}
            </h3>
            <p className="text-sm text-muted-foreground">{t("settingsPage.stgDangerZoneDesc")}</p>
          </div>
          <Button
            variant="outline"
            onClick={() => setDeleteDialogOpen(true)}
            className="w-full border-destructive/40 text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="w-4 h-4 mr-2" /> {t("settingsPage.stgDeleteAccount")}
          </Button>
        </div>
            </div>
            <div id="settings-help" hidden={activeSection !== "help"} className="settings-panel">
        <GamerSettingsSection
          title={st("How STAGE works")}
          description={st("Replay the onboarding tutorial. Same modal on desktop and phone.")}
          icon={BookOpen}
        >
          <Button type="button" onClick={() => setTutorialOpen(true)} className="w-full sm:w-auto">{st("Open tutorial")}</Button>
        </GamerSettingsSection>

        {/* Community / Discord */}
        <div className="space-y-3">
          <div>
            <h3 className="text-lg leading-relaxed font-bold text-foreground">{t("nav.community")}</h3>
            <p className="text-sm text-muted-foreground">{t("settingsPage.stgCommunityDesc")}</p>
          </div>
          <DiscordJoinCard variant="compact" />
        </div>


            </div>
            <footer className="settings-footer" hidden={!["preferences", "notifications"].includes(activeSection)}>
        {/* Save Button */}
        <Button
          onClick={handleSave}
          disabled={loading}
          className="settings-save"
        >
          {loading ? t("settingsPage.saving") : t("settingsPage.saveChanges")}
        </Button>

            </footer>
          </div>
        </div>
      </div>

      <AlertDialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          setDeleteDialogOpen(open);
          if (!open) {
            setDeleteConfirm("");
            setDeleting(false);
          }
        }}
      >
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" /> {t("settingsPage.stgDeleteAccount")}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground space-y-2">
              <span className="block">{t("settingsPage.stgDeleteWarning")} <strong className="text-foreground">{t("settingsPage.stgCannotUndo")}</strong></span>
              <span className="block pt-2">{t("settingsPage.stgTypeToConfirm")}</span>
              <input
                value={deleteConfirm}
                onChange={e => setDeleteConfirm(e.target.value)}
                placeholder={t("settingsPage.stgTypeDelete")}
                className="w-full mt-2 px-3 py-2 rounded-lg bg-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-destructive"
              />
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel type="button" className="border-border">{t("commonPages.cancel")}</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteConfirm !== "DELETE" || deleting}
              onClick={() => void handleConfirmDeleteAccount()}
            >
              {deleting ? t("settingsPage.stgDeleting") : t("settingsPage.stgDeleteMyAccount")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <TutorialPopup
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        intent={readAccountIntent(user?.id)}
      />
    </main>
  );
}
