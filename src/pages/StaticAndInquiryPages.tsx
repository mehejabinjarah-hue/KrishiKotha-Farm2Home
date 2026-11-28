import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import type { InquiryType } from '../../shared/types';
import { useAppState } from '../hooks/useAppState';
import { apiRequest } from '../lib/apiClient';
import {
  Badge,
  Breadcrumbs,
  Button,
  Icon,
  SafeImage,
} from '../components/ui';

function InquiryForm({
  type,
  title,
  subtitle,
  extraFields,
}: {
  type: InquiryType;
  title: string;
  subtitle: string;
  extraFields?: Array<{ key: string; label: string; placeholder: string }>;
}) {
  const { isDemoMode, showToast } = useAppState();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [extra, setExtra] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (isDemoMode) {
        setSubmittedRef(`KK-DEMO-${Math.floor(1000 + Math.random() * 9000)}`);
        showToast('Demo inquiry preview submitted.');
        return;
      }
      const res = await apiRequest<{ id: string }>('/api/inquiries', {
        method: 'POST',
        body: {
          type,
          name,
          phone,
          email: email || '',
          message,
          extra: Object.keys(extra).length > 0 ? extra : undefined,
        },
      });
      setSubmittedRef(res.id.slice(0, 8).toUpperCase());
      showToast('Submitted! Our Dhaka field team will reach out shortly.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit inquiry.');
    } finally {
      setBusy(false);
    }
  };

  if (submittedRef) {
    return (
      <div className="rounded-2xl bg-cream ghost-border p-8 text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center mx-auto">
          <Icon name="check" className="text-[26px]" />
        </div>
        <h3 className="font-display text-xl font-bold text-ink">Thank you, {name}!</h3>
        <p className="text-sm text-on-surface-variant">
          Your inquiry reference is <strong className="text-primary">#{submittedRef}</strong>. Our coordinator calls back within 24 hours.
        </p>
        <Button variant="outline" onClick={() => setSubmittedRef(null)}>
          Submit Another Message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl bg-white ghost-border p-6 space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
        <p className="text-xs text-on-surface-variant mt-1">{subtitle}</p>
      </div>

      {error && (
        <div className="rounded-lg bg-error/10 border border-error/25 px-3.5 py-2.5 text-xs font-medium text-error">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-ink mb-1">Full Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full h-11 px-3.5 rounded-lg bg-cream/40 ghost-border text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-ink mb-1">
            Bangladesh Phone Number *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01712345678"
            className="w-full h-11 px-3.5 rounded-lg bg-cream/40 ghost-border text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-ink mb-1">Email (Optional)</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full h-11 px-3.5 rounded-lg bg-cream/40 ghost-border text-sm"
        />
      </div>

      {extraFields?.map((f) => (
        <div key={f.key}>
          <label className="block text-xs font-semibold text-ink mb-1">{f.label}</label>
          <input
            type="text"
            value={extra[f.key] ?? ''}
            onChange={(e) => setExtra((prev) => ({ ...prev, [f.key]: e.target.value }))}
            placeholder={f.placeholder}
            className="w-full h-11 px-3.5 rounded-lg bg-cream/40 ghost-border text-sm"
          />
        </div>
      ))}

      <div>
        <label className="block text-xs font-semibold text-ink mb-1">Details / Message *</label>
        <textarea
          required
          minLength={5}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us what you need..."
          className="w-full p-3.5 rounded-lg bg-cream/40 ghost-border text-sm"
        />
      </div>

      <Button type="submit" size="lg" loading={busy}>
        Submit Inquiry
      </Button>
    </form>
  );
}

export function AboutPage() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'About KrishiKotha' }]} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-4">
          <Badge variant="secondary">Our Mission</Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
            Rebuilding Trust Between Bangladeshi Farms and City Kitchens
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
            KrishiKotha (কৃষিকথা) replaces multi-layered wholesale middlemen with transparent morning collection hubs in Bogura, Rajshahi, Pabna, Manikganj, and Dinajpur—ensuring growers keep 82% of the retail value while Dhaka families receive lab-checked same-day harvests.
          </p>
        </div>
        <div className="lg:col-span-6 rounded-2xl overflow-hidden ghost-border aspect-[4/3] bg-cream">
          <SafeImage
            src="/images/hero/bangladesh-farm-hero.jpg"
            alt="Bangladesh agricultural farm landscape"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}

export function TraceabilityPage() {
  const steps = [
    {
      step: '01',
      title: '5:00 AM Dawn Harvest',
      desc: 'Partner farmers harvest ordered lots only at daybreak—never held in cold storage for days.',
    },
    {
      step: '02',
      title: 'Regional Collection Hub Screening',
      desc: 'Each crate passes visual grading plus rapid formalin, carbide, and heavy-residue screening.',
    },
    {
      step: '03',
      title: 'Batch QR Tagging & Crating',
      desc: 'Crates receive a unique trace batch ID linking farmer name, upazila, and test time.',
    },
    {
      step: '04',
      title: 'Tejgaon & Uttara Dhaka Dispatch',
      desc: 'Dedicated morning vans arrive at our Dhaka hubs before 11:00 AM for doorstep delivery.',
    },
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Our Traceability' }]} />

      <div className="max-w-2xl space-y-2">
        <Badge variant="primary">Farm-to-Fork Protocol</Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
          How Every Pack Is Traced & Tested
        </h1>
        <p className="text-sm text-on-surface-variant">
          Click any product on KrishiKotha to inspect its live chain-of-custody log from field harvest to Dhaka delivery.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {steps.map((s) => (
          <div key={s.step} className="rounded-2xl bg-white ghost-border p-5 space-y-2">
            <span className="font-display text-2xl font-extrabold text-primary">{s.step}</span>
            <h2 className="font-display text-base font-bold text-ink">{s.title}</h2>
            <p className="text-xs text-on-surface-variant leading-relaxed">{s.desc}</p>
          </div>
        ))}
      </div>

      <Link to="/shop">
        <Button size="lg">Browse Traceable Harvests →</Button>
      </Link>
    </div>
  );
}

export function ContactPage() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Contact Us' }]} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <h1 className="font-display text-3xl font-extrabold text-ink">Contact Dhaka Support</h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Questions about your morning dispatch, freshness replacement, or wholesale orders? Reach our Dhaka team directly.
          </p>
          <div className="rounded-2xl bg-cream ghost-border p-5 space-y-2.5 text-sm">
            <p>
              <strong>Hotline:</strong> +880 9612-445566 (7 AM – 9 PM)
            </p>
            <p>
              <strong>Email:</strong> hello@krishikotha.bd
            </p>
            <p>
              <strong>Tejgaon Hub:</strong> Plot 14, Tejgaon Industrial Area, Dhaka 1208
            </p>
            <p>
              <strong>Uttara Hub:</strong> Road 7, Sector 4, Uttara, Dhaka 1230
            </p>
          </div>
        </div>
        <div className="lg:col-span-7">
          <InquiryForm
            type="contact"
            title="Send Us a Message"
            subtitle="We reply to all Dhaka household inquiries within 2 hours during dispatch hours."
          />
        </div>
      </div>
    </div>
  );
}

export function SellPage() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Become a Seller' }]} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <Badge variant="secondary">For Bangladeshi Farmers & Cooperatives</Badge>
          <h1 className="font-display text-3xl font-extrabold text-ink">
            Partner With KrishiKotha
          </h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Earn fair direct payouts within 48 hours of Dhaka hub delivery. Our field agronomists assist with GAP practices, residue testing, and crate logistics.
          </p>
        </div>
        <div className="lg:col-span-7">
          <InquiryForm
            type="seller"
            title="Farmer & Grower Onboarding Form"
            subtitle="Share your district, upazila, and primary crops."
            extraFields={[
              { key: 'district', label: 'District & Upazila', placeholder: 'e.g. Shibganj, Bogura' },
              { key: 'crops', label: 'Primary Crops Grown', placeholder: 'e.g. Deshi Tomato, Lal Shak, Potato' },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

export function CommunityBuyingPage() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Community Buying' }]} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <Badge variant="primary">Apartment & Office Groups</Badge>
          <h1 className="font-display text-3xl font-extrabold text-ink">
            Neighborhood Group Order Program
          </h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Coordinate 15+ households in your Dhaka apartment building or office to receive weekly harvest crates with zero delivery fees and flat 12% savings.
          </p>
        </div>
        <div className="lg:col-span-7">
          <InquiryForm
            type="community_building"
            title="Register Your Apartment or Office"
            subtitle="We assign a dedicated Tuesday/Friday drop slot for your building."
            extraFields={[
              { key: 'building', label: 'Apartment / Building Name & Area', placeholder: 'e.g. Greenview Tower, Dhanmondi 27' },
              { key: 'households', label: 'Estimated Participating Households', placeholder: 'e.g. 20 apartments' },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

export function InfoPage({
  title,
  badge,
  sections,
}: {
  title: string;
  badge: string;
  sections: Array<{ heading: string; body: string }>;
}) {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: title }]} />
      <Badge variant="secondary">{badge}</Badge>
      <h1 className="font-display text-3xl font-extrabold text-ink">{title}</h1>
      <div className="space-y-4">
        {sections.map((s) => (
          <div key={s.heading} className="rounded-2xl bg-white ghost-border p-5 space-y-1.5">
            <h2 className="font-display text-base font-bold text-ink">{s.heading}</h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">{s.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
      <Icon name="eco" className="text-[44px] text-primary" />
      <h1 className="font-display text-3xl font-extrabold text-ink">Page Not Found</h1>
      <p className="text-sm text-on-surface-variant">
        The harvest page you requested could not be found.
      </p>
      <Link to="/">
        <Button>Return to KrishiKotha Home</Button>
      </Link>
    </div>
  );
}
