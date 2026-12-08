export function renderAbout(view) {
  view.innerHTML = `
    <div class="page container">
      <h1 class="page__title">About ShopHaven</h1>
      <div style="max-width:720px;background:var(--c-surface);padding:28px;border-radius:var(--radius);box-shadow:var(--shadow-sm);line-height:1.7;">
        <p style="margin-bottom:14px;">ShopHaven is a modern online marketplace built to give you a delightful shopping experience — millions of products, fast delivery, and prices you'll love.</p>
        <p style="margin-bottom:14px;">From the latest electronics and smartphones to home essentials, fashion, books, and more, we bring trusted brands and great deals together in one place.</p>
        <p style="margin-bottom:14px;"><strong>Our promise:</strong> honest pricing, real customer reviews, secure checkout, and hassle-free returns.</p>
        <p>This is a demo application built for showcase purposes. Orders and payments on this site are simulated.</p>
      </div>
    </div>
  `;
}
