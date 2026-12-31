import { firestore } from './firebase-client';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

const RESUME_HOSTS = ['drive.google.com', 'docs.google.com', 'wetransfer.com', 'www.wetransfer.com', 'we.tl'];
const VIDEO_HOSTS = [...RESUME_HOSTS, 'youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'];

function validLink(value: string, hosts: string[]): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && hosts.includes(url.hostname.toLowerCase());
  } catch { return false; }
}

export function initCareers(): void {
  const form = document.querySelector<HTMLFormElement>('[data-careers-form]');
  if (!form) return;
  const errorEl = form.querySelector<HTMLElement>('[data-careers-error]')!;
  const statusEl = form.querySelector<HTMLElement>('[data-careers-status]')!;
  const fallbackEl = form.querySelector<HTMLElement>('[data-careers-fallback]')!;
  const mailtoEl = form.querySelector<HTMLAnchorElement>('[data-careers-mailto]')!;
  const submitBtn = form.querySelector<HTMLButtonElement>('[data-careers-submit]')!;
  const showError = (m: string) => { errorEl.textContent = m; errorEl.hidden = false; statusEl.hidden = true; };
  const showStatus = (m: string) => { statusEl.textContent = m; statusEl.hidden = false; errorEl.hidden = true; };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    fallbackEl.hidden = true;
    const data = new FormData(form);
    if (String(data.get('website') || '').trim()) return;
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const country = String(data.get('country') || '').trim();
    const portfolio = String(data.get('portfolio') || '').trim();
    const experience = String(data.get('experience') || '').trim();
    const resumeLink = String(data.get('resumeLink') || '').trim();
    const videoLink = String(data.get('videoLink') || '').trim();
    if (!name) return showError('Please enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError('Please enter a valid email address.');
    if (!country) return showError('Please enter your country.');
    if (!portfolio) return showError('Please add at least one portfolio link to your published writing.');
    if (!experience) return showError('Please tell us about your experience.');
    if (!validLink(resumeLink, RESUME_HOSTS)) return showError('Please paste a valid https Google Drive or WeTransfer resume link, shared so anyone with the link can view it.');
    if (!validLink(videoLink, VIDEO_HOSTS)) return showError('Please paste a valid https Google Drive, WeTransfer or unlisted YouTube video link, shared so anyone with the link can view it. Your video must be maximum 30 seconds.');
    if (!data.get('consent')) return showError('Please tick the consent box so we can consider your application.');

    const subject = encodeURIComponent('Freelance Content Writer application');
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\nCountry: ${country}\n\nPortfolio links:\n${portfolio}\n\nExperience:\n${experience}\n\nResume link: ${resumeLink}\n30-second video link: ${videoLink}`);
    mailtoEl.href = `mailto:airlinejournal@gmail.com?subject=${subject}&body=${body}`;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';
    showStatus('Submitting your application.');
    try {
      await addDoc(collection(firestore(), 'jobApplications'), {
        role: 'Freelance Content Writer', name, email, country, portfolio, experience,
        resumeLink, videoLink, createdAt: serverTimestamp()
      });
      form.reset();
      submitBtn.textContent = 'Application sent';
      showStatus('Thank you. Your application has been received. Please keep your resume and video links working and shared with anyone with the link. We will be in touch if your experience matches what we need.');
    } catch (error) {
      console.error('Careers application submission failed', error);
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit application';
      fallbackEl.hidden = false;
      showError('Online submission did not work, so nothing has been received yet. Please use the email option below, which includes your resume and video links.');
      fallbackEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });
}
