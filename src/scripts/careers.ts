import { firebaseApp, firestore } from './firebase-client';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytes } from 'firebase/storage';

const RESUME_MAX = 5 * 1024 * 1024;
const VIDEO_MAX = 50 * 1024 * 1024;
const VIDEO_MAX_SECONDS = 35;
const RESUME_EXT = ['pdf', 'doc', 'docx'];
const VIDEO_EXT = ['mp4', 'webm', 'mov'];

function ext(name: string): string {
  return name.split('.').pop()?.toLowerCase() || '';
}

function videoDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    const done = (value: number | null) => { URL.revokeObjectURL(url); resolve(value); };
    video.onloadedmetadata = () => done(Number.isFinite(video.duration) ? video.duration : null);
    video.onerror = () => done(null);
    setTimeout(() => done(null), 8000);
    video.src = url;
  });
}

export function initCareers(): void {
  const form = document.querySelector<HTMLFormElement>('[data-careers-form]');
  if (!form) return;
  const errorEl = form.querySelector<HTMLElement>('[data-careers-error]')!;
  const statusEl = form.querySelector<HTMLElement>('[data-careers-status]')!;
  const fallbackEl = form.querySelector<HTMLElement>('[data-careers-fallback]')!;
  const mailtoEl = form.querySelector<HTMLAnchorElement>('[data-careers-mailto]')!;
  const submitBtn = form.querySelector<HTMLButtonElement>('[data-careers-submit]')!;
  const videoInput = form.querySelector<HTMLInputElement>('input[name="video"]')!;
  const hintEl = form.querySelector<HTMLElement>('[data-video-hint]')!;

  const showError = (message: string) => {
    errorEl.textContent = message;
    errorEl.hidden = false;
    statusEl.hidden = true;
  };
  const showStatus = (message: string) => {
    statusEl.textContent = message;
    statusEl.hidden = false;
    errorEl.hidden = true;
  };

  videoInput.addEventListener('change', async () => {
    const file = videoInput.files?.[0];
    if (!file) return;
    const duration = await videoDuration(file);
    if (duration !== null) {
      hintEl.textContent = duration <= VIDEO_MAX_SECONDS
        ? `Video length: ${Math.round(duration)} seconds. Perfect.`
        : `Video length: ${Math.round(duration)} seconds. Please trim it to about 30 seconds (maximum ${VIDEO_MAX_SECONDS}).`;
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    fallbackEl.hidden = true;
    const data = new FormData(form);
    if (String(data.get('website') || '').trim()) return; // honeypot
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const country = String(data.get('country') || '').trim();
    const portfolio = String(data.get('portfolio') || '').trim();
    const experience = String(data.get('experience') || '').trim();
    const resume = data.get('resume') as File | null;
    const video = data.get('video') as File | null;

    if (!name) return showError('Please enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError('Please enter a valid email address.');
    if (!country) return showError('Please enter your country.');
    if (!portfolio) return showError('Please add at least one portfolio link to your published writing.');
    if (!experience) return showError('Please tell us about your experience.');
    if (!resume || resume.size === 0) return showError('Please upload your resume (PDF or DOC).');
    if (!RESUME_EXT.includes(ext(resume.name))) return showError('Resume must be a PDF or DOC file.');
    if (resume.size > RESUME_MAX) return showError('Resume is too large. Maximum size is 5 MB.');
    if (!video || video.size === 0) return showError('Please upload your 30-second video instead of a cover letter.');
    if (!VIDEO_EXT.includes(ext(video.name))) return showError('Video must be MP4, WebM or MOV.');
    if (video.size > VIDEO_MAX) return showError('Video is too large. Maximum size is 50 MB.');
    if (!data.get('consent')) return showError('Please tick the consent box so we can consider your application.');

    submitBtn.disabled = true;
    submitBtn.textContent = 'Checking video…';
    const duration = await videoDuration(video);
    if (duration !== null && duration > VIDEO_MAX_SECONDS) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit application';
      return showError(`Your video is ${Math.round(duration)} seconds. Please trim it to about 30 seconds (maximum ${VIDEO_MAX_SECONDS} seconds) and try again.`);
    }

    const buildMailto = () => {
      const subject = encodeURIComponent('Freelance Content Writer application');
      const body = encodeURIComponent(
        `Name: ${name}\nEmail: ${email}\nCountry: ${country}\n\nPortfolio links:\n${portfolio}\n\nExperience:\n${experience}\n\nAttached: resume (${resume.name}) and 30-second video (${video.name}).`
      );
      return `mailto:airlinejournal@gmail.com?subject=${subject}&body=${body}`;
    };

    try {
      submitBtn.textContent = 'Uploading…';
      showStatus('Uploading your resume and video. Please keep this page open.');
      const appId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const storage = getStorage(firebaseApp());
      const resumePath = `job-applications/${appId}/resume.${ext(resume.name)}`;
      const videoPath = `job-applications/${appId}/video.${ext(video.name)}`;
      await uploadBytes(ref(storage, resumePath), resume, { contentType: resume.type || 'application/octet-stream' });
      await uploadBytes(ref(storage, videoPath), video, { contentType: video.type || 'application/octet-stream' });
      await addDoc(collection(firestore(), 'jobApplications'), {
        role: 'Freelance Content Writer',
        name, email, country, portfolio, experience,
        resumePath, videoPath,
        resumeName: resume.name, videoName: video.name,
        videoSeconds: duration !== null ? Math.round(duration) : null,
        createdAt: serverTimestamp()
      });
      form.reset();
      submitBtn.textContent = 'Application sent';
      showStatus('Thank you. Your application, resume and video have been received. We will be in touch if your experience matches what we need.');
    } catch (error) {
      console.error('Careers application upload failed', error);
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit application';
      mailtoEl.href = buildMailto();
      fallbackEl.hidden = false;
      showError('Online upload did not work, so nothing has been received yet. Please use the email option below and attach your resume and video.');
      fallbackEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });
}
