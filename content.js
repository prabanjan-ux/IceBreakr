if (!document.getElementById('icebreakr-styles')) {
  const style = document.createElement('style');
  style.id = 'icebreakr-styles';
  style.textContent = `
    @keyframes icebreakr-spin {
      to { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(style);
}

function scrapeProfile() {
  const topCard = document.querySelector('main section');

  if (!topCard) {
    return {
      name: 'this person',
      headline: 'a professional on LinkedIn',
      location: 'unknown location',
      about: 'no about section available',
      recentPost: 'no recent posts found'
    };
  }

  const name = topCard.querySelector('h1, h2')?.innerText?.trim();

  const headline =
    [...topCard.querySelectorAll('p')]
      .map(p => p.innerText.trim())
      .find(text => text.length > 20 && !text.includes('followers') && !text.includes('connections'))
    || [...topCard.querySelectorAll('p')]
      .map(p => p.innerText.trim())
      .find(text => text.includes('|') && text.length > 20);

  const location = [...topCard.querySelectorAll('p')]
    .map(p => p.innerText.trim())
    .find(text =>
      text.includes('Area') ||
      text.includes('India') ||
      text.includes('United States') ||
      text.includes('UK') ||
      text.includes('Canada')
    );

  const aboutSection = [...document.querySelectorAll('section')]
    .find(sec => sec.innerText?.toLowerCase().startsWith('about'));

  const about = aboutSection?.innerText
    ?.replace(/^about/i, '')
    ?.trim()
    ?.slice(0, 500);

  const recentPost = [...document.querySelectorAll('span, div, p')]
    .map(el => el.innerText?.trim())
    .find(text =>
      text &&
      text.length > 150 &&
      !text.includes('followers') &&
      !text.includes('connections') &&
      !text.includes('Show all') &&
      !text.includes('See more')
    );

  return {
    name:       name                       || 'this person',
    headline:   headline                   || 'a professional on LinkedIn',
    location:   location                   || 'unknown location',
    about:      about                      || 'no about section available',
    recentPost: recentPost?.slice(0, 300)  || 'no recent posts found'
  };
}

function injectButton() {
  if (document.getElementById('icebreakr-btn')) return;

  const profileCard =
    document.querySelector('.ph5.pb5') ||
    document.querySelector('main section:first-of-type') ||
    document.querySelector('.pv-top-card');

  if (!profileCard) {
    console.log('Profile card not found');
    return;
  }

  const actionBtn = [...profileCard.querySelectorAll('button, a')]
    .find(el => {
      const text = el.innerText?.trim().toLowerCase();
      return (
        text === 'connect' ||
        text === 'message' ||
        text?.includes('connect')
      ) && el.offsetParent !== null;
    });

  if (!actionBtn) {
    console.log('Action button not found inside profile card');
    return;
  }

  const btn = document.createElement('button');
  btn.id = 'icebreakr-btn';
  btn.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" stroke-width="2">
      <path d="M12 2L13.8 8.2L20 10L13.8 11.8L12 18L10.2 11.8L4 10L10.2 8.2L12 2Z"/>
    </svg>
    <span>Generate Message</span>
  `;
  btn.style.cssText = `
    background: #0a66c2;
    color: white;
    border: none;
    border-radius: 999px;
    height: 40px;
    padding: 0 18px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
    transition: all .2s ease;
    box-shadow: 0 1px 2px rgba(0,0,0,.12);
    margin-left: 8px;
    white-space: nowrap;
  `;

  btn.addEventListener('mouseenter', () => {
    if (!btn.disabled) btn.style.background = '#004182';
  });
  btn.addEventListener('mouseleave', () => {
    if (!btn.disabled) btn.style.background = '#0a66c2';
  });

  btn.addEventListener('click', async (e) => {
    e.preventDefault();
    e.stopPropagation();

    btn.innerHTML = `
      <div style="
        width: 14px; height: 14px;
        border: 2px solid rgba(255,255,255,.4);
        border-top-color: white;
        border-radius: 50%;
        animation: icebreakr-spin .7s linear infinite;
      "></div>
      <span>Generating...</span>
    `;
    btn.disabled = true;
    btn.style.opacity = '0.8';
    btn.style.cursor = 'not-allowed';

    try {
      const profile = scrapeProfile();
      const response = await chrome.runtime.sendMessage({
        type: 'GENERATE_MESSAGE',
        profile
      });

      if (response?.error) {
        alert(response.error);
      } else {
        showModal(response.messages);
      }
    } catch (err) {
      alert('Failed to generate message');
    }

    btn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 2L13.8 8.2L20 10L13.8 11.8L12 18L10.2 11.8L4 10L10.2 8.2L12 2Z"/>
      </svg>
      <span>Generate Message</span>
    `;
    btn.disabled = false;
    btn.style.opacity = '1';
    btn.style.cursor = 'pointer';
  });

  actionBtn.insertAdjacentElement('afterend', btn);
  console.log('IceBreakr button inserted ✅');
}

function showModal(messages) {
  document.getElementById('icebreakr-modal')?.remove();
  document.getElementById('icebreakr-backdrop')?.remove();

  const profile = scrapeProfile();
  const labels = ['Recommended', 'Casual', 'Personal'];

  const backdrop = document.createElement('div');
  backdrop.id = 'icebreakr-backdrop';
  backdrop.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,.45);
    backdrop-filter: blur(6px);
    z-index: 99998;
  `;
  backdrop.addEventListener('click', () => {
    backdrop.remove();
    modal.remove();
  });

  const modal = document.createElement('div');
  modal.id = 'icebreakr-modal';

  modal.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -48%);
    opacity: 0;
    width: 640px;
    max-width: 92vw;
    max-height: 85vh;
    overflow-y: auto;
    background: white;
    border-radius: 18px;
    box-shadow: 0 20px 60px rgba(0,0,0,.25);
    z-index: 99999;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
  `;

  const header = document.createElement('div');
  header.style.cssText = `
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding: 24px;
    border-bottom: 1px solid #e8e8e8;
    position: sticky;
  top: 0;
  background: white;
  z-index: 1;
  `;

  const titleWrap = document.createElement('div');
  titleWrap.innerHTML = `
    <div style="font-size:20px; font-weight:600; color:#191919;">
      Personalized Connection Messages
    </div>
    <div style="margin-top:6px; font-size:13px; color:#666;">
      AI-generated outreach tailored to this profile
    </div>
    <div style="margin-top:16px; font-size:15px; font-weight:600; color:#191919;">
      ${profile.name}
    </div>
    <div style="margin-top:4px; font-size:13px; color:#666;">
      ${profile.headline}
    </div>
  `;

  const closeBtn = document.createElement('button');
  closeBtn.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" stroke-width="2">
      <path d="M18 6L6 18"/>
      <path d="M6 6L18 18"/>
    </svg>
  `;
  closeBtn.style.cssText = `
    width: 36px; height: 36px;
    border: none; border-radius: 50%;
    background: #f3f3f3;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; transition: .2s; flex-shrink: 0;
  `;
  closeBtn.addEventListener('mouseenter', () => closeBtn.style.background = '#e7e7e7');
  closeBtn.addEventListener('mouseleave', () => closeBtn.style.background = '#f3f3f3');
  closeBtn.addEventListener('click', () => {
    backdrop.remove();
    modal.remove();
  });

  header.appendChild(titleWrap);
  header.appendChild(closeBtn);
  modal.appendChild(header);

  const body = document.createElement('div');
  body.style.padding = '20px';

  messages.forEach((msg, i) => {
    const card = document.createElement('div');
    card.style.cssText = `
      border: 1px solid #e8e8e8;
      border-radius: 14px;
      padding: 18px;
      margin-bottom: 16px;
      transition: .2s ease;
    `;
    card.addEventListener('mouseenter', () => {
      card.style.borderColor = '#0a66c2';
      card.style.transform = 'translateY(-1px)';
    });
    card.addEventListener('mouseleave', () => {
      card.style.borderColor = '#e8e8e8';
      card.style.transform = 'translateY(0)';
    });

    const badge = document.createElement('div');
    badge.innerText = labels[i];
    badge.style.cssText = `
      display: inline-flex;
      background: #eef3f8;
      color: #0a66c2;
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 12px;
      font-weight: 600;
      margin-bottom: 12px;
    `;

    if (i === 0) {
      badge.style.background = '#dff6dd';
      badge.style.color = '#137333';
    }

    const text = document.createElement('div');
    text.innerText = msg;
    text.style.cssText = `
      color: #191919;
      font-size: 15px;
      line-height: 1.7;
      white-space: pre-wrap;
      margin-bottom: 16px;
    `;

    const copyBtn = document.createElement('button');
    copyBtn.innerHTML = `
      <svg width="15" height="15" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" stroke-width="2">
        <rect x="9" y="9" width="13" height="13" rx="2"/>
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
      </svg>
      Copy
    `;
    copyBtn.style.cssText = `
      background: #eef3f8;
      color: #0a66c2;
      border: none;
      border-radius: 999px;
      height: 36px;
      padding: 0 14px;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 600;
      transition: .2s;
    `;
    copyBtn.addEventListener('mouseenter', () => copyBtn.style.background = '#dce6f1');
    copyBtn.addEventListener('mouseleave', () => copyBtn.style.background = '#eef3f8');
    copyBtn.addEventListener('click', async () => {
      await navigator.clipboard.writeText(msg);
      copyBtn.innerHTML = `
        <svg width="15" height="15" viewBox="0 0 24 24"
          fill="none" stroke="currentColor" stroke-width="2">
          <path d="M20 6L9 17L4 12"/>
        </svg>
        Copied
      `;
      setTimeout(() => {
        copyBtn.innerHTML = `
          <svg width="15" height="15" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" stroke-width="2">
            <rect x="9" y="9" width="13" height="13" rx="2"/>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
          Copy
        `;
      }, 1500);
    });

    card.appendChild(badge);
    card.appendChild(text);
    card.appendChild(copyBtn);
    body.appendChild(card);
  });

  modal.appendChild(body);
  document.body.appendChild(backdrop);
  document.body.appendChild(modal);

  requestAnimationFrame(() => {
    modal.style.transition = 'all .2s ease';
    modal.style.opacity = '1';
    modal.style.transform = 'translate(-50%, -50%)';
  });
}

let lastUrl = location.href;
let injectTimeout = null;

const observer = new MutationObserver(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    clearTimeout(injectTimeout);
    injectTimeout = setTimeout(() => {
      injectButton();
    }, 1000);
  }
});

observer.observe(document.body, {
  childList: true,
  subtree: true
});

if (document.readyState === 'complete') {
  setTimeout(injectButton, 2000);
} else {
  window.addEventListener('load', () => setTimeout(injectButton, 2000));
}