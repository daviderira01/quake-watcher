import { useState, useEffect } from "react";
import { Phone, Plus, Trash2, AlertTriangle, PhoneCall, X, User } from "lucide-react";
import { useGetAlerts, getGetAlertsQueryKey } from "@workspace/api-client-react";
import { useUserLocation } from "@/hooks/useLocation";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface Contact {
  id: string;
  name: string;
  phone: string;
}

const STORAGE_KEY = "earthquake-alert.emergency-contacts";

function loadContacts(): Contact[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Contact[]) : [];
  } catch {
    return [];
  }
}

function saveContacts(contacts: Contact[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
}

export default function EmergencyContacts() {
  const { t } = useI18n();
  const { location } = useUserLocation();
  const [contacts, setContacts] = useState<Contact[]>(() => loadContacts());
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [editId, setEditId] = useState<string | null>(null);

  const alertParams = {
    lat: location?.lat ?? undefined,
    lng: location?.lng ?? undefined,
    radius: 500,
  };

  const { data: alerts } = useGetAlerts(alertParams, {
    query: {
      queryKey: getGetAlertsQueryKey(alertParams),
      refetchInterval: 60000,
    },
  });

  const hasActiveAlerts = (alerts ?? []).some(
    (a) => a.level === "red" || a.level === "orange"
  );

  useEffect(() => {
    saveContacts(contacts);
  }, [contacts]);

  const openAdd = () => {
    setEditId(null);
    setName("");
    setPhone("");
    setShowForm(true);
  };

  const openEdit = (contact: Contact) => {
    setEditId(contact.id);
    setName(contact.name);
    setPhone(contact.phone);
    setShowForm(true);
  };

  const handleSave = () => {
    const trimName = name.trim();
    const trimPhone = phone.trim();
    if (!trimName || !trimPhone) return;

    if (editId) {
      setContacts((prev) =>
        prev.map((c) => (c.id === editId ? { ...c, name: trimName, phone: trimPhone } : c))
      );
    } else {
      setContacts((prev) => [
        ...prev,
        { id: Date.now().toString(), name: trimName, phone: trimPhone },
      ]);
    }
    setShowForm(false);
    setName("");
    setPhone("");
    setEditId(null);
  };

  const handleRemove = (id: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const handleCallAll = () => {
    contacts.forEach((c, i) => {
      setTimeout(() => {
        window.open(`tel:${c.phone}`, "_blank");
      }, i * 500);
    });
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">
            {t("emergency.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5 font-mono">
            {t("emergency.subtitle")}
          </p>
        </div>
        <button
          data-testid="button-add-contact"
          onClick={openAdd}
          className="flex items-center gap-2 px-3 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          {t("emergency.add")}
        </button>
      </div>

      {/* Active Alerts Banner */}
      {hasActiveAlerts && contacts.length > 0 && (
        <div
          data-testid="emergency-alert-banner"
          className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 rounded-lg bg-red-500/15 border border-red-500/40 glow-red"
        >
          <div className="flex items-center gap-2 flex-1">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 animate-pulse" />
            <p className="text-sm text-foreground font-medium">
              {t("emergency.alertBanner")}
            </p>
          </div>
          <button
            data-testid="button-call-all"
            onClick={handleCallAll}
            className="flex items-center gap-2 px-4 py-2 rounded-md bg-red-500 text-white text-sm font-semibold hover:bg-red-600 transition-colors shrink-0"
          >
            <PhoneCall className="w-4 h-4" />
            {t("emergency.callAll")}
          </button>
        </div>
      )}

      {/* Add/Edit Form */}
      {showForm && (
        <div className="p-5 rounded-lg bg-card border border-card-border space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider font-mono">
              {editId ? t("emergency.editTitle") : t("emergency.newTitle")}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:bg-secondary transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-muted-foreground font-mono block mb-1.5">
                {t("emergency.nameLabel")}
              </label>
              <input
                data-testid="input-contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("emergency.namePlaceholder")}
                className="w-full text-sm bg-secondary border border-border rounded-md px-3 py-2 text-foreground placeholder:text-muted-foreground/50 font-mono focus:outline-none focus:border-primary/50 transition-colors"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground font-mono block mb-1.5">
                {t("emergency.phoneLabel")}
              </label>
              <input
                data-testid="input-contact-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t("emergency.phonePlaceholder")}
                className="w-full text-sm bg-secondary border border-border rounded-md px-3 py-2 text-foreground placeholder:text-muted-foreground/50 font-mono focus:outline-none focus:border-primary/50 transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 justify-end">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm rounded-md bg-secondary text-secondary-foreground hover:bg-accent transition-colors"
            >
              {t("emergency.cancel")}
            </button>
            <button
              data-testid="button-save-contact"
              type="button"
              onClick={handleSave}
              disabled={!name.trim() || !phone.trim()}
              className="px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {t("emergency.save")}
            </button>
          </div>
        </div>
      )}

      {/* Contact List */}
      {contacts.length === 0 ? (
        <div className="py-16 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-card border border-card-border flex items-center justify-center">
            <Phone className="w-7 h-7 text-muted-foreground opacity-40" />
          </div>
          <h3 className="text-sm font-medium text-foreground">{t("emergency.noContacts")}</h3>
          <p className="text-sm text-muted-foreground mt-1">{t("emergency.addFirst")}</p>
          <button
            onClick={openAdd}
            className="mt-4 flex items-center gap-2 mx-auto px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            {t("emergency.add")}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {contacts.map((contact) => (
            <div
              key={contact.id}
              data-testid={`contact-${contact.id}`}
              className={cn(
                "flex items-center gap-4 p-4 rounded-lg bg-card border border-card-border",
                hasActiveAlerts && "border-red-500/30 bg-red-500/5"
              )}
            >
              <div className="w-10 h-10 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{contact.name}</p>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">{contact.phone}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`tel:${contact.phone}`}
                  data-testid={`button-call-${contact.id}`}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors",
                    hasActiveAlerts
                      ? "bg-red-500 text-white hover:bg-red-600"
                      : "bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30"
                  )}
                >
                  <Phone className="w-3.5 h-3.5" />
                  {t("emergency.call")}
                </a>
                <button
                  type="button"
                  onClick={() => openEdit(contact)}
                  className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                  aria-label="Edit"
                >
                  <User className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  data-testid={`button-remove-${contact.id}`}
                  onClick={() => handleRemove(contact.id)}
                  className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:bg-red-500/15 hover:text-red-400 transition-colors"
                  aria-label={t("emergency.remove")}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}

          {contacts.length > 1 && (
            <button
              data-testid="button-call-all-bottom"
              onClick={handleCallAll}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-primary/30 bg-primary/10 hover:bg-primary/15 text-primary text-sm font-semibold transition-colors"
            >
              <PhoneCall className="w-4 h-4" />
              {t("emergency.callAll")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
