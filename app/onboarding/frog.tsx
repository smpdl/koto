import styles from './onboarding.module.css';

export function Frog() {
  return (
    <svg className={styles.frog} viewBox="0 0 174 136" width="174" height="136"
      fill="none" aria-hidden="true" focusable="false">
      <circle cx="87" cy="67" r="66" fill="#e2ecd5"/>
      <circle cx="87" cy="67" r="53" fill="#d4e4c4"/>
      <ellipse cx="87" cy="126" rx="47" ry="6" fill="#b8cca9"/>
      <path d="M28 23l1.6 3.5L33 28l-3.4 1.5L28 33l-1.6-3.5L23 28l3.4-1.5L28 23Zm123 43 1.5 3.5L156 71l-3.5 1.5L151 76l-1.5-3.5L146 71l3.5-1.5L151 66Z" fill="#f8f8f0" stroke="#91b47a" strokeLinejoin="round"/>
      <path d="M48 72c0-25 15-40 39-40s39 15 39 40c0 24-16 43-39 43S48 96 48 72Z" fill="#a6c98d" stroke="#6d985c" strokeWidth="1.6"/>
      <path d="M47 111c1 9 15 14 40 14s39-5 40-14c2-10-10-23-19-24H66c-9 1-21 14-19 24Z" fill="#98b981" stroke="#6d985c" strokeWidth="1.6"/>
      <path d="M49 42c0-15 3-26 20-26h36c17 0 20 11 20 26" stroke="#91b47a" strokeWidth="1.5"/>
      <g fill="#91b979" stroke="#6d985c" strokeWidth="1.6">
        <ellipse cx="59" cy="33" rx="20" ry="21"/>
        <ellipse cx="115" cy="33" rx="20" ry="21"/>
      </g>
      <g className={styles.frogEyes}>
        <g fill="#f8f8ed">
          <ellipse cx="59" cy="33" rx="12.6" ry="14"/>
          <ellipse cx="115" cy="33" rx="12.6" ry="14"/>
        </g>
        <g fill="#304b32">
          <ellipse cx="60" cy="34" rx="6.4" ry="7"/>
          <ellipse cx="116" cy="34" rx="6.4" ry="7"/>
        </g>
        <g fill="#fff">
          <circle cx="63" cy="30" r="2.5"/>
          <circle cx="119" cy="30" r="2.5"/>
        </g>
      </g>
      <ellipse cx="54" cy="65" rx="7" ry="3.5" fill="#efb69f"/>
      <ellipse cx="120" cy="65" rx="7" ry="3.5" fill="#efb69f"/>
      <path d="M76 65c3.2 4.2 7 6.2 11 6.2s7.8-2 11-6.2" stroke="#537b4b" strokeWidth="2.2" strokeLinecap="round"/>
      <path d="M52 91c-6 2-7 12-2 18m72-18c6 2 7 12 2 18" stroke="#70995e" strokeWidth="2" strokeLinecap="round"/>
      <path d="M54 90c11-4 22-4 33 2 11-6 22-6 33-2l-4 28c-11-4-19-3-29 2-10-5-18-6-29-2l-4-28Z" fill="#adc398" stroke="#729662" strokeWidth="1.5" strokeLinejoin="round"/>
      <path d="M55 89c12-5 23-4 32 2 9-6 20-7 32-2l-3.5 27c-11-4-19-3-28.5 2-9.5-5-17.5-6-28.5-2L55 89Z" fill="#fffdf0" stroke="#899d71" strokeLinejoin="round"/>
      <path d="M87 92v25" stroke="#ced5b4"/>
      <g fill="#52714b" fontSize="11" fontWeight="700" textAnchor="middle" fontFamily="Noto Sans JP, Yu Gothic, sans-serif">
        <text x="71" y="105">言</text>
        <text x="103" y="105">葉</text>
      </g>
    </svg>
  );
}
