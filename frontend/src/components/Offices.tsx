import { Building2, MapPin } from 'lucide-react';
import { motion } from 'motion/react';
import { Badge } from './ui/Badge';
import { Container, SectionWrapper } from './ui/Layout';

const offices = [
  {
    type: 'Head Office',
    name: 'STPI Ranchi',
    address: 'Software Technology Parks of India (STPI), Namkum Industrial Area, Namkum, Ranchi, Jharkhand – 834010',
    mapQuery: 'Software Technology Parks of India STPI Namkum Industrial Area Ranchi 834010',
  },
  {
    type: 'Branch Office',
    name: 'Lets Work, Andheri',
    address: '601, 6th Floor, VKG Corporate Centre, Andheri–Kurla Road, near Chakala Metro Station, Andheri East, Mumbai, Maharashtra 400059',
    mapQuery: '6th Floor, VKG Corporate Centre, 601, Andheri - Kurla Rd, near Metro Station Chakala (J B Nagar), above axis bank, Ajit Nagar, J B Nagar, Andheri East, Mumbai, Maharashtra 400059',
  },
  {
    type: 'Branch Office',
    name: 'Eco Space Business Park',
    address: 'Block 2A, 5th Floor, Action Area II, New Town, Kolkata – 700160',
    mapQuery: 'Eco Space Business Park Block 2A 5th Floor Action Area II New Town Kolkata 700160',
  },
];

export default function Offices() {
  return (
    <SectionWrapper id="offices" background="light">
      <Container>
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <Badge variant="secondary" className="mb-4 border border-orange-200">
            Our Presence
          </Badge>
          <h2 className="mb-4 text-3xl font-bold font-display text-slate-900 md:text-4xl">
            Our Offices &amp; Branches
          </h2>
          <p className="text-slate-600">
            Visit our head office in Ranchi or connect with our branch offices in Mumbai and Kolkata.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {offices.map((office, index) => (
            <motion.a
              key={office.name}
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(office.mapQuery)}`}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="group block rounded-2xl border border-orange-100 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:shadow-xl"
              aria-label={`Open ${office.name} in Google Maps`}
            >
              <div className="mb-5 flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-400 px-3 py-1.5 text-sm font-semibold text-slate-950">
                  <Building2 size={16} />
                  {office.type}
                </span>
                <MapPin className="text-orange-500 transition-transform duration-300 group-hover:scale-110" size={25} />
              </div>
              <h3 className="mb-3 text-xl font-bold text-slate-900">{office.name}</h3>
              <p className="leading-relaxed text-slate-600">{office.address}</p>
              <span className="mt-5 inline-block text-sm font-semibold text-orange-600 group-hover:text-orange-700">
                View on Google Maps
              </span>
            </motion.a>
          ))}
        </div>
      </Container>
    </SectionWrapper>
  );
}
