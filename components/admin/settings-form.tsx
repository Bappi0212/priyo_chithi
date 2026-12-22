"use client";

import { Info, MessageCircle, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { WhatsAppIcon } from "@/components/icons";
import {
  Button,
  ButtonLink,
  Card,
  CardHeader,
  Field,
  Input,
  useToast,
} from "@/components/ui";
import { formatBnDateTimeFromIso, formatTaka, toEnDigits } from "@/lib/bn";
import { apiFetch, getErrorMessage } from "@/lib/client/api";
import { PACKAGES } from "@/lib/constants";
import { cleanDomain, displayLink } from "@/lib/site";
import type { PackageId, SiteSettings } from "@/lib/types";
import { formatPhoneDisplay, normalizePhone } from "@/lib/utils";
import {
  FORM_ERROR_KEY,
  settingsPatchSchema,
  zodErrorToFields,
} from "@/lib/validation";
import { buildEnquiryMessage, buildWhatsAppLink } from "@/lib/whatsapp";
import { AdminContainer, AdminPageHeader } from "./page-header";

interface FormState {
  whatsapp_number: string;
  facebook_url: string;
  domain: string;
  prices: Record<PackageId, string>;
}

type Errors = Record<string, string>;

function toForm(settings: SiteSettings): FormState {
  return {
    whatsapp_number: settings.whatsapp_number,
    facebook_url: settings.facebook_url,
    domain: settings.domain,
    prices: Object.fromEntries(
      PACKAGES.map((pack) => [pack.id, String(settings.prices[pack.id])]),
    ) as Record<PackageId, string>,
  };
}

/** A price typed as digits (Bengali digits allowed), or `null` when it is not a whole number. */
function parsePrice(text: string): number | null {
  const digits = toEnDigits(text).trim();
  return /^\d{1,7}$/.test(digits) ? Number(digits) : null;
}

export interface SettingsFormProps {
  settings: SiteSettings;
}

export function SettingsForm({ settings }: SettingsFormProps) {
  const router = useRouter();
  const toast = useToast();

  const [source, setSource] = useState(settings);
  const [form, setForm] = useState(() => toForm(settings));
  if (settings !== source) {
    setSource(settings);
    setForm(toForm(settings));
  }

  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  /** Bring the first invalid field into view once its error has rendered. */
  const focusFirstInvalid = () => {
    requestAnimationFrame(() => {
      const field = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (!field) return;
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      field.scrollIntoView({ block: "center", behavior: smooth ? "smooth" : "auto" });
      field.focus({ preventScroll: true });
    });
  };

  const digits = normalizePhone(form.whatsapp_number);
  const phoneValid = digits.length >= 8 && digits.length <= 15;
  const domain = cleanDomain(form.domain);

  const setField = (key: "whatsapp_number" | "facebook_url" | "domain", value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => (current[key] ? { ...current, [key]: "" } : current));
  };
  const setPrice = (id: PackageId, value: string) => {
    setForm((current) => ({ ...current, prices: { ...current.prices, [id]: value } }));
    const key = `prices.${id}`;
    setErrors((current) => (current[key] ? { ...current, [key]: "" } : current));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const parsed = settingsPatchSchema.safeParse(form);
    if (!parsed.success) {
      const fields = zodErrorToFields(parsed.error);
      setErrors(fields);
      toast.error({
        title: "Please check the highlighted fields",
        description: fields[FORM_ERROR_KEY],
        duration: 4000,
      });
      focusFirstInvalid();
      return;
    }

    setSaving(true);
    setErrors({});
    const result = await apiFetch<{ settings: SiteSettings }>("/api/admin/settings", {
      method: "PUT",
      json: parsed.data,
    });
    setSaving(false);

    if (!result.ok) {
      setErrors(result.error.fields ?? {});
      focusFirstInvalid();
      toast.error({ title: "Settings were not saved", description: getErrorMessage(result) });
      return;
    }
    setSource(result.data.settings);
    setForm(toForm(result.data.settings));
    toast.success("Settings saved", "সেটিংস সংরক্ষিত হয়েছে।");
    router.refresh();
  };

  return (
    <AdminContainer width="narrow">
      <AdminPageHeader
        title="Settings"
        titleBn="সেটিংস"
        description="Your business contact details and package prices."
      />

      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-gold-500/40 bg-gold-50 p-4">
        <Info aria-hidden="true" className="mt-1 size-5 shrink-0 text-gold-700" />
        <p className="text-base leading-[1.75] text-ink-800">
          These values appear on the landing page (order buttons, prices and footer) and
          in the credit footer of every invitation, so guests can reach you. Changes go
          live within moments.
        </p>
      </div>

      <form ref={formRef} onSubmit={submit} noValidate className="space-y-6">
        <Card padding="md">
          <CardHeader
            as="h2"
            title="Contact & links"
            description="যোগাযোগের তথ্য · where clients and guests reach you."
          />
          <div className="space-y-5">
            <Field
              label="Business WhatsApp number · হোয়াটসঅ্যাপ নম্বর"
              required
              error={errors.whatsapp_number}
              hint={
                phoneValid ? (
                  <>
                    Saved as <strong className="font-semibold">{formatPhoneDisplay(digits)}</strong>{" "}
                    (wa.me/{digits})
                  </>
                ) : (
                  "Type the number the way you dial it, e.g. 01712-345678."
                )
              }
            >
              <Input
                name="whatsapp_number"
                type="tel"
                inputMode="tel"
                autoComplete="off"
                placeholder="01712-345678"
                value={form.whatsapp_number}
                onChange={(event) => setField("whatsapp_number", event.target.value)}
                leading={<MessageCircle />}
              />
            </Field>
            <div>
              <ButtonLink
                href={buildWhatsAppLink(buildEnquiryMessage(), digits)}
                newTab
                variant="whatsapp"
                size="sm"
                disabled={!phoneValid}
                leftIcon={<WhatsAppIcon />}
              >
                Test chat · চ্যাট পরীক্ষা করুন
              </ButtonLink>
              <p className="mt-2 text-[15px] leading-[1.7] text-ink-500">
                Opens WhatsApp with this number, exactly as a visitor of the landing page would.
              </p>
            </div>

            <Field
              label="Facebook page link · ফেসবুক পেজ"
              optionalText="optional"
              error={errors.facebook_url}
              hint="Leave empty to hide the Facebook button."
            >
              <Input
                name="facebook_url"
                type="url"
                inputMode="url"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="https://www.facebook.com/priyochithibd"
                value={form.facebook_url}
                onChange={(event) => setField("facebook_url", event.target.value)}
              />
            </Field>

            <Field
              label="Display domain · ডোমেইন"
              required
              error={errors.domain}
              hint={
                <>
                  Shown in client links, for example{" "}
                  <span className="font-semibold break-all">
                    {displayLink(domain, "rony-sadia")}
                  </span>
                  . No https:// or path.
                </>
              }
            >
              <Input
                name="domain"
                inputMode="url"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="priyochithi.com"
                value={form.domain}
                onChange={(event) => setField("domain", event.target.value)}
              />
            </Field>
          </div>
        </Card>

        <Card padding="md">
          <CardHeader
            as="h2"
            title="Package prices"
            description="প্যাকেজের দাম, টাকায় · shown to visitors in Bengali numerals."
          />
          <div className="space-y-5">
            {PACKAGES.map((pack) => {
              const price = parsePrice(form.prices[pack.id]);
              return (
                <Field
                  key={pack.id}
                  label={
                    <>
                      {pack.name_en}{" "}
                      <span className="font-normal text-ink-500">· {pack.name_bn}</span>
                    </>
                  }
                  required
                  error={errors[`prices.${pack.id}`]}
                  hint={
                    price === null ? (
                      "Enter a whole number of taka."
                    ) : (
                      <>
                        Visitors will see{" "}
                        <strong className="font-serif font-semibold text-maroon-900">
                          {formatTaka(price)}
                        </strong>
                      </>
                    )
                  }
                >
                  <Input
                    name={`price_${pack.id}`}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="0"
                    value={form.prices[pack.id]}
                    onChange={(event) => setPrice(pack.id, event.target.value)}
                    leading={<span aria-hidden="true">৳</span>}
                  />
                </Field>
              );
            })}
          </div>
        </Card>

        {errors[FORM_ERROR_KEY] ? (
          <p role="alert" className="text-base leading-[1.7] text-red-700">
            {errors[FORM_ERROR_KEY]}
          </p>
        ) : null}

        {/* Save sits on the start side from sm up: toasts appear bottom-right and must never cover it. */}
        <div className="flex flex-col gap-3 sm:flex-row-reverse sm:items-center sm:justify-between">
          <p className="text-[15px] leading-[1.7] text-ink-500">
            Last saved {formatBnDateTimeFromIso(settings.updated_at)}
          </p>
          <Button
            type="submit"
            size="lg"
            loading={saving}
            loadingText="Saving…"
            leftIcon={<Save />}
            className="w-full sm:w-auto"
          >
            Save settings · সংরক্ষণ করুন
          </Button>
        </div>
      </form>
    </AdminContainer>
  );
}
