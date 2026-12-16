'use client';
import { useState } from 'react';

const SZ = ['S', 'M', 'L', 'XL'], RM = n => 'RM' + n;
const st = p => {
  const n = SZ.reduce((a, s) => a + (+p.stock[s] || 0), 0);
  return p.status === 'Unavailable' || (p.status !== 'Pre-Order' && n < 1) ? 'Sold Out' : p.status;
};
const ok = (p, s) => st(p) !== 'Sold Out' && (p.status === 'Pre-Order' || (+p.stock[s] || 0) > 0);
const Tag = ({ p }) => <span className={'tag ' + (st(p) === 'Sold Out' ? 'bad' : 'ok')}>{st(p)}</span>;

function Img({ p, idx, setIdx }) {
  const imgs = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
  if (!imgs.length) return <div className="img">DYN / NO IMAGE</div>;
  const cur = ((idx || 0) % imgs.length + imgs.length) % imgs.length;
  const move = (e, d) => {
    e.stopPropagation();
    setIdx(p.id, (cur + d + imgs.length) % imgs.length);
  };
  return (
    <div className="img" style={{ position: 'relative' }}>
      <img src={imgs[cur]} alt={p.title} />
      {imgs.length > 1 && (
        <div
          style={{
            position: 'absolute',
            inset: 'auto 8px 8px 8px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 6
          }}
        >
          <button type="button" className="sm" onClick={e => move(e, -1)}>←</button>
          <span className="tag">{cur + 1} / {imgs.length}</span>
          <button type="button" className="sm" onClick={e => move(e, 1)}>→</button>
        </div>
      )}
    </div>
  );
}

export default function Shop({ products, qr }) {
  const [sel, setSel] = useState({}), [step, setStep] = useState('home'), [f, setF] = useState({ name: '', address: '', phone: '' }), [rc, setRc] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [imgMap, setImgMap] = useState({});
  const setIdx = (id, i) => setImgMap(m => ({ ...m, [id]: i }));
  const feat = products.find(p => p.featured) || products[0], rest = products.filter(p => p !== feat), p = products.find(x => x.id === sel.pid);
  const Sizes = ({ x }) => <div className="row" style={{ margin: '10px 0' }}>{SZ.map(s => <button key={s} className={'sz ' + (sel.pid === x.id && sel.size === s ? 'on' : '')} disabled={!ok(x, s)} onClick={() => setSel({ pid: x.id, size: s })}>{s}</button>)}</div>;
  const buy = x => { if (sel.pid !== x.id) return alert('Pick a size first'); setStep('ship'); scrollTo(0, 0); };
  const Sum = () => <div className="card"><b>{p.title}</b> · {sel.size}<br /><span className="price">{RM(p.price)}</span> <span className="mu">all-in · free delivery{p.status === 'Pre-Order' ? ' · PRE-ORDER' : ''}</span></div>;
  const next = () => { if (!f.name.trim() || f.address.trim().length < 10 || f.phone.replace(/\D/g, '').length < 9) return alert('Please fill all details (address with postcode/state).'); setStep('pay'); };
  async function submit() {
    setBusy(true); setErr('');
    const fd = new FormData(); fd.append('pid', p.id); fd.append('size', sel.size);
    Object.entries(f).forEach(([k, v]) => fd.append(k, v)); fd.append('receipt', rc);
    const r = await fetch('/api/order', { method: 'POST', body: fd }), j = await r.json().catch(() => ({}));
    setBusy(false); r.ok ? setStep('done') : setErr(j.error || 'Something went wrong.');
  }
  if (!feat) return <p className="mu">No drops yet.</p>;
  if (step === 'ship') return <><h2 style={{ margin: '18px 0' }}>1 / 2 · Shipping</h2><Sum />
    <label>Full name</label><input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
    <label>Full address (street, postcode, state)</label><textarea rows={3} value={f.address} onChange={e => setF({ ...f, address: e.target.value })} />
    <label>Phone (WhatsApp, e.g. 60123456789)</label><input inputMode="tel" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} />
    <button onClick={next}>Confirm</button><p className="mu" onClick={() => setStep('home')}>← Back</p></>;
  if (step === 'pay') return <><h2 style={{ margin: '18px 0' }}>2 / 2 · Payment</h2><Sum />
    <div className="card" style={{ textAlign: 'center' }}><p className="price">Pay {RM(p.price)}</p><div className="img" style={{ aspectRatio: '1', maxWidth: 280, margin: 'auto' }}>{qr ? <img src={qr} alt="Bank QR" /> : 'QR NOT SET YET'}</div></div>
    <label>Upload payment receipt (image)</label><input type="file" accept="image/*" onChange={e => setRc(e.target.files[0] || null)} />
    {rc && <img className="thumb" style={{ width: 140, height: 140 }} src={URL.createObjectURL(rc)} alt="Receipt preview" />}
    {err && <p className="bad" style={{ border: 0 }}>{err}</p>}
    <button disabled={!rc || busy} onClick={submit}>{busy ? 'Submitting…' : 'Confirm purchase'}</button><p className="mu" onClick={() => setStep('ship')}>← Back</p></>;
  if (step === 'done') return <div className="card" style={{ marginTop: 24 }}><h2>Purchase completed</h2><p>Thank you! Your order and receipt are being reviewed. We'll WhatsApp you on +{f.phone.replace(/\D/g, '')} once payment is verified.</p><button onClick={() => location.href = '/'}>Back to shop</button></div>;
  return <>
    <p className="mu" style={{ marginBottom: 0 }}>MAIN DROP</p>
    <div className="card">
      <Img p={feat} idx={imgMap[feat.id]} setIdx={setIdx} />
      <div className="row" style={{ justifyContent: 'space-between', marginTop: 10 }}><h2>{feat.title}</h2><Tag p={feat} /></div>
      <p className="mu">{feat.fit}</p><p>{feat.descr}</p>
      <div className="price">{RM(feat.price)} <span className="tag">Free Shipping · Delivery on us</span></div>
      <Sizes x={feat} />
      <button disabled={st(feat) === 'Sold Out'} onClick={() => buy(feat)}>{feat.status === 'Pre-Order' ? 'Pre-order now' : 'Buy now'}</button>
    </div>
    <h3 style={{ marginTop: 28 }}>Archive</h3>
    <div className="grid" style={{ marginTop: 12 }}>
      {rest.map(x => (
        <div key={x.id}>
          <Img p={x} idx={imgMap[x.id]} setIdx={setIdx} />
          <div style={{ marginTop: 6 }}><Tag p={x} /></div>
          <b>{x.title}</b>
          <div className="price" style={{ fontSize: 16 }}>{RM(x.price)}</div>
          <Sizes x={x} />
          <button className="sm" style={{ width: '100%' }} disabled={st(x) === 'Sold Out'} onClick={() => buy(x)}>Buy</button>
        </div>
      ))}
    </div>
  </>;
}