import { useEffect, useState } from 'react';
import { Facebook, Twitter, Instagram, Linkedin, Mail, Phone, MapPin, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { InputField } from './ui/InputField';
import { PrimaryButton } from './ui/Buttons';

const offices = [
  { name: 'Head Office: STPI Ranchi', address: 'Software Technology Parks of India (STPI), Namkum Industrial Area, Namkum, Ranchi, Jharkhand – 834010', url: 'https://www.google.com/maps/search/?api=1&query=Software+Technology+Parks+of+India+STPI+Namkum+Industrial+Area+Ranchi+834010' },
  { name: 'Branch Office: Lets Work, Andheri', address: '601, 6th Floor, VKG Corporate Centre, Andheri–Kurla Road, near Chakala Metro Station, Andheri East, Mumbai, Maharashtra 400059', url: 'https://www.google.com/maps/search/?api=1&query=6th+Floor%2C+VKG+Corporate+Centre%2C+601%2C+Andheri+-+Kurla+Rd%2C+near+Metro+Station+Chakala+%28J+B+Nagar%29%2C+above+axis+bank%2C+Ajit+Nagar%2C+J+B+Nagar%2C+Andheri+East%2C+Mumbai%2C+Maharashtra+400059' },
  { name: 'Branch Office: Eco Space Business Park', address: 'Block 2A, 5th Floor, Action Area II, New Town, Kolkata – 700160', url: 'https://www.google.com/maps/search/?api=1&query=Eco+Space+Business+Park+Block+2A+5th+Floor+Action+Area+II+New+Town+Kolkata+700160' },
];

const linkClass = 'transition-colors hover:text-orange-400 focus-visible:text-orange-400';

export default function Footer() {
  const [ranchiTime, setRanchiTime] = useState('');

  useEffect(() => {
    const updateTime = () => setRanchiTime(new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false,
    }).format(new Date()));
    updateTime();
    const timer = window.setInterval(updateTime, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <footer className="border-t border-slate-800 bg-slate-900 pt-12 pb-28 text-slate-300 sm:pb-10">
      <div className="mx-auto max-w-7xl pl-4 pr-24 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.15fr_0.8fr_1.15fr] lg:gap-14">
          <div>
            <img src="/logoWhite.png" alt="BN IntelHub Pvt Ltd Logo" className="mb-4 h-12 w-auto object-contain" />
            <p className="max-w-sm leading-relaxed text-slate-300">
              A premier EdTech and Software Development company committed to bridging the gap between academia and industry through world-class training and innovative software solutions.
            </p>
            <div className="mt-5 flex gap-3">
              <a href="https://www.instagram.com/bn_intel_hub" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="rounded-full bg-slate-800 p-2.5 text-orange-400 transition-colors hover:bg-slate-700 hover:text-orange-300"><Instagram size={19} /></a>
              <a href="https://www.facebook.com/profile.php?id=61575484154751" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="rounded-full bg-slate-800 p-2.5 text-orange-400 transition-colors hover:bg-slate-700 hover:text-orange-300"><Facebook size={19} /></a>
              <span aria-label="Twitter coming soon" title="Twitter coming soon" className="cursor-not-allowed rounded-full bg-slate-800 p-2.5 text-slate-400"><Twitter size={19} /></span>
              <a href="https://www.linkedin.com/company/bn-intelhub-pvt-ltd/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="rounded-full bg-slate-800 p-2.5 text-orange-400 transition-colors hover:bg-slate-700 hover:text-orange-300"><Linkedin size={19} /></a>
            </div>
          </div>

          <div>
            <h2 className="mb-4 text-lg font-bold text-white">Company</h2>
            <ul className="space-y-2.5">
              <li><Link to="/about" className={linkClass}>About Us</Link></li>
              <li><span className="cursor-not-allowed text-slate-400" title="Careers page coming soon">Careers</span></li>
              <li><Link to="/#services" className={linkClass}>Development Services</Link></li>
              <li><Link to="/privacy-policy" className={linkClass}>Privacy Policy</Link></li>
              <li><Link to="/terms-and-conditions" className={linkClass}>Terms &amp; Conditions</Link></li>
              <li><Link to="/cancellation-refund-policy" className={linkClass}>Cancellation &amp; Refund Policy</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-lg font-bold text-white">Subscribe to our newsletter</h2>
            <div className="flex flex-col gap-2 sm:flex-row">
              <InputField type="email" aria-label="Email for newsletter" placeholder="Enter your email" className="border-slate-700 bg-slate-800 text-white placeholder:text-slate-400" />
              <PrimaryButton className="shrink-0 border-none px-5 py-3 text-sm">Subscribe</PrimaryButton>
            </div>
            <h3 className="mb-3 mt-6 font-bold text-white">Contact Us</h3>
            <ul className="space-y-2.5">
              <li className="flex items-center gap-3"><Phone size={18} className="shrink-0 text-orange-400" /><a href="tel:+918936078905" className={linkClass}>+91 8936078905</a></li>
              <li className="flex items-center gap-3"><Mail size={18} className="shrink-0 text-orange-400" /><a href="mailto:bnintelhub@gmail.com" className={linkClass}>bnintelhub@gmail.com</a></li>
              <li className="flex items-center gap-3"><Mail size={18} className="shrink-0 text-orange-400" /><a href="mailto:bnintelhub.services@gmail.com" className={linkClass}>bnintelhub.services@gmail.com</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-700/70 pt-7">
          <h2 className="mb-5 text-lg font-bold text-white">Our Offices</h2>
          <div className="grid gap-6 md:grid-cols-3 md:gap-8">
            {offices.map((office) => (
              <a key={office.name} href={office.url} target="_blank" rel="noopener noreferrer" className={`flex items-start gap-3 ${linkClass}`}>
                <MapPin size={19} className="mt-1 shrink-0 text-orange-400" />
                <span><strong className="mb-1 block font-semibold text-white">{office.name}</strong><span className="leading-relaxed">{office.address}</span></span>
              </a>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-slate-700/70 pt-5 pr-16 text-sm text-slate-300 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:pr-0">
          <p>&copy; {new Date().getFullYear()} BN Intelhub Pvt Ltd. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="flex items-center gap-2"><Clock size={16} className="text-orange-400" /> Ranchi, India{ranchiTime && ` · ${ranchiTime} IST`}</span>
            <a href="https://maps.app.goo.gl/XGpoPUUBM7SBPjtTA" target="_blank" rel="noopener noreferrer" className={linkClass}>View on Map</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
