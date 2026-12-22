// Which pages a question points to, shared by Olivia's server and the panel's
// backup script (2026-12-17). It moved here from server/concierge.js so the
// panel can use it without bundling the system prompt and the company facts.
import { SERVICE_ROUTES } from './routes.ts';

// A question that names a service gets that service's page (2026-12-13), at most
// two of them; one that only asks about services in general gets the hub.
const SERVICE_LINKS={
  agents:['AI agents & automation',/\bagents?\b|automat|workflow|zapier|\bn8n\b|inbox|invoices?|data entry|\bcrm\b|follow[- ]?up/i],
  strategy:['AI audit & strategy sprint',/strateg|audit|roadmap|consult|where to start|readiness/i],
  rag:['Knowledge assistants (RAG)',/\brag\b|retrieval|knowledge|documents?|manuals?|policies|chat ?bots?/i],
  build:['Custom software development',/software|web ?apps?|websites?|mobile apps?|\bios\b|android|portal|dashboard|integrat/i],
  video:['AI video production',/video|film|explainer|editing|captions?|reels?|youtube|tiktok/i],
  launch:['AI product development',/\bsaas\b|\bmvp\b|startup|prototype|(?:product|app) idea/i],
  games:['Game development',/\bgames?\b|gaming|gamif|three\.?js|webgl|\b3d\b|gohattan/i],
};
const serviceHref=tag=>`/services/${SERVICE_ROUTES.find(route=>route.tag===tag).slug}/`;
export function linksFor(text) {
  const links=[];
  const add=(label,href)=>{if(!links.some(link=>link.href===href))links.push({label,href})};
  // School visitors get Schoolz first: its own site, then a way for the team to reach out.
  const school=/schools?\b|schoolz|district|\bpta\b|principal|classroom|education|edtech|k-?12|parents|students|teachers/i.test(text);
  if(school)add('Visit schoolz.me','https://schoolz.me/');
  // Questions about Olivia herself, Sunny or our own agents get their case study first
  // (2026-12-21), and Sunny's own page when Sunny is named.
  if(/olivia|lucia|sunny|(?:your|own) (?:ai )?agents|agents[^?.]*(?:yourselves|you (?:run|use|have|built?))|who are you|are you (?:an? )?(?:ai|bot|robot|human|real|person)|website assistant/i.test(text))add('Meet our AI agents','/products/agents/');
  if(/sunny/i.test(text))add('Meet Sunny','/sunny/');
  // A school's website or app is Schoolz, so it never gets the custom-software page.
  const named=Object.entries(SERVICE_LINKS).filter(([tag,[,pattern]])=>pattern.test(text)&&!(school&&tag==='build')).slice(0,2);
  for(const [tag,[label]] of named)add(label,serviceHref(tag));
  if(/mumu|staffy|schoolz|cafecito|loomino|kabonzo|uesdad|dog kitchen|products?|apps?|music|learn/i.test(text))add('Explore our products','/products/');
  if(!named.length&&/services?|automati|agents?|software|develop|strategy|rag|video|build/i.test(text))add('Explore services','/services/');
  if(/team|people|founder|victor/i.test(text))add('Meet the team','/team/');
  if(/process|how.*work|steps/i.test(text))add('How we work','/process/');
  if(/games?|arcade|play/i.test(text))add('Visit the arcade','/arcade/');
  if(/partner|claude|about|history/i.test(text))add('About Geeking Out','/about/');
  // No contact link: the panel's lead card is the way to reach a person (2026-12-04).
  return links.slice(0,3);
}
