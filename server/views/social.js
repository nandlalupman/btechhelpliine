const profile = 'https://www.instagram.com/btechhelpline/';
const post = 'https://www.instagram.com/p/DbOlm01E4Lc/';
function socialSection() {
  return `<link rel="stylesheet" href="/social.css"><section class="section social-home"><div class="shell"><div><span class="eyebrow">KEEP IN TOUCH</span><h2>Find us on Instagram.</h2><p>Visit @btechhelpline and keep the conversation going. For a personal admission question, use <a href="/messages/">your private messages</a>.</p></div><div class="social-links"><a class="button" href="${profile}" target="_blank" rel="noopener noreferrer">@btechhelpline ↗</a><a class="text-link" href="${post}" target="_blank" rel="noopener noreferrer">Open Instagram post ↗</a></div></div></section>`;
}
module.exports = { profile, post, socialSection };
