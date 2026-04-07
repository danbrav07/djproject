import { useState, useEffect } from "react";
import { User, Bell, Shield, Palette, Loader2, QrCode } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/use-auth";
import { db } from "@/lib/db";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

const SettingsPage = () => {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [isSaving, setIsSaving] = useState(false);
  
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [twoFactorData, setTwoFactorData] = useState<{ secret: string; qr: string } | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

  const [settings, setSettings] = useState({
    sslExpiring: true,
    siteDown: true,
    newLogin: true,
    twoFactor: false,
    ...user?.settings
  });

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      if (user.settings) setSettings(prev => ({ ...prev, ...user.settings }));
    }
  }, [user]);

  const handleSave = async () => {
    setIsSaving(true);
    await updateUser({ name, email, settings });
    setIsSaving(false);
  };

  const toggleSetting = (key: string) => {
    if (key === 'twoFactor' && !settings.twoFactor) {
      handleSetup2FA();
      return;
    }
    setSettings(prev => ({ ...prev, [key]: !prev[key as keyof typeof settings] }));
  };

  const handleSetup2FA = async () => {
    if (!user) return;
    console.log("Setting up 2FA for email:", user.email);
    try {
      const res = await db.generate2FA(user.id, user.email);
      console.log("2FA Generation Response:", res);
      setTwoFactorData(res);
      setShow2FAModal(true);
    } catch (err) {
      console.error("2FA Setup Error:", err);
    }
  };


  const verifyAndEnable2FA = async () => {
    if (!user || !twoFactorData) return;
    setIsVerifying(true);
    const res = await db.verify2FA(user.id, twoFactorData.secret, otpCode);
    if (res.success) {
      setSettings(prev => ({ ...prev, twoFactor: true }));
      await updateUser({ settings: { ...settings, twoFactor: true } });
      setShow2FAModal(false);
    }
    setIsVerifying(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h1 className="text-2xl font-semibold tracking-tight">Настройки</h1>

      {/* Profile */}
      <section className="bg-card border border-border rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-3 mb-2">
          <User className="w-5 h-5 text-primary" />
          <h2 className="font-medium">Профиль</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Имя</label>
            <Input 
              value={name} 
              onChange={(e) => setName(e.target.value)}
              className="bg-secondary border-border" 
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Email</label>
            <Input 
              value={email} 
              onChange={(e) => setEmail(e.target.value)}
              className="bg-secondary border-border" 
            />
          </div>
        </div>
        <Button onClick={handleSave} disabled={isSaving} size="sm">
          {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          Сохранить
        </Button>
      </section>

      {/* Notifications */}
      <section className="bg-card border border-border rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-3 mb-2">
          <Bell className="w-5 h-5 text-primary" />
          <h2 className="font-medium">Уведомления</h2>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm">SSL истекает</span>
          <Switch 
            checked={settings.sslExpiring} 
            onCheckedChange={() => toggleSetting('sslExpiring')} 
          />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm">Сайт недоступен</span>
          <Switch 
            checked={settings.siteDown} 
            onCheckedChange={() => toggleSetting('siteDown')} 
          />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm">Новый вход в аккаунт</span>
          <Switch 
            checked={settings.newLogin} 
            onCheckedChange={() => toggleSetting('newLogin')} 
          />
        </div>
      </section>

      {/* Security */}
      <section className="bg-card border border-border rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-3 mb-2">
          <Shield className="w-5 h-5 text-primary" />
          <h2 className="font-medium">Безопасность</h2>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm">Двухфакторная аутентификация</p>
            <p className="text-xs text-muted-foreground">Дополнительный уровень защиты</p>
          </div>
          <Switch 
            checked={settings.twoFactor} 
            onCheckedChange={() => toggleSetting('twoFactor')} 
          />
        </div>

        <Dialog open={show2FAModal} onOpenChange={setShow2FAModal}>
          <DialogContent className="max-w-xs text-center">
            <DialogHeader>
              <DialogTitle>Настройка 2FA</DialogTitle>
              <DialogDescription>
                Сканируйте QR-код в приложении
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-center p-4 bg-white rounded-lg">
              {twoFactorData && <img src={twoFactorData.qr} alt="2FA QR" />}
            </div>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground font-mono truncate">{twoFactorData?.secret}</p>
              <div className="flex justify-center">
                <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode}>
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <Button onClick={verifyAndEnable2FA} disabled={otpCode.length !== 6 || isVerifying} className="w-full">
                {isVerifying ? "Проверка..." : "Подтвердить"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm">SSO через Google</p>
            <p className="text-xs text-muted-foreground">Подключено</p>
          </div>
          <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">Активно</span>
        </div>
      </section>
    </div>
  );
};

export default SettingsPage;


