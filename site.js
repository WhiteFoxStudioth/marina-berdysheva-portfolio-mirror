/* Marina Berdysheva — portfolio navigation, media viewer and inquiry delivery. */
(async () => {
  'use strict';
// Loaded only by the mirror's inline delivery build.
function sendMirrorInquiry(data, endpoint){
  return new Promise((resolve,reject)=>{
    const nonce=crypto.randomUUID();
    const trace=[];
    function note(event){trace.push({ms:Date.now()-started,event});if(trace.length>40)trace.shift();try{sessionStorage.setItem('portfolio.mirror.receipt.trace.v1',JSON.stringify({nonce,trace}));}catch(_){}}
    const started=Date.now();note('post-start');
    const frame=document.createElement('iframe');
    frame.name='inquiry_'+nonce;
    frame.hidden=true;frame.title='';frame.setAttribute('aria-hidden','true');
    const post=document.createElement('form');
    post.hidden=true;post.method='POST';post.target=frame.name;
    post.action=endpoint+'?mirror=1&inline=1&lang='+document.documentElement.lang;
    const fields={...data,nonce,returnOrigin:location.origin};
    for(const [name,value] of Object.entries(fields)){
      const input=document.createElement('input');
      input.type='hidden';input.name=name;input.value=value;post.append(input);
    }
    let timer,pollTimer,pollScript,pollExpiry,pollCallback,done=false,attempt=0;
    function finish(error,result){
      if(done)return;done=true;note(error?'timeout-or-network-error':result.ok?'confirmed':result.rate?'rate-limited':'server-error');clearTimeout(timer);clearTimeout(pollTimer);clearPoll();
      window.removeEventListener('message',receive);
      window.removeEventListener('beforeunload',pending);
      frame.remove();post.remove();
      if(error)reject(error);else resolve(result);
    }
    function clearPoll(){
      clearTimeout(pollExpiry);
      if(pollScript){pollScript.remove();pollScript=null;}
      if(pollCallback){delete window[pollCallback];pollCallback=null;}
    }
    function pollReceipt(){
      if(done)return;
      clearPoll();
      const name='portfolioReceipt_'+nonce.replace(/-/g,'')+'_'+(++attempt);
      pollCallback=name;
      const current=()=>!done&&pollCallback===name;
      const retry=()=>{if(!current())return;clearPoll();pollTimer=setTimeout(pollReceipt,1800);};
      const accept=(m,transport)=>{
        if(!current())return;
        if(!m||m.nonce!==nonce||!['pending','ok','rate','error'].includes(m.status)){note(transport+'-invalid');return;}
        note(transport+'-'+m.status);
        if(m.status!=='pending')finish(null,{ok:m.status==='ok',rate:m.status==='rate'});
      };
      window[name]=m=>accept(m,'jsonp');
      const receiptUrl=endpoint+'?receipt='+encodeURIComponent(nonce)+'&callback='+encodeURIComponent(name);
      // Read the same non-sensitive receipt as text where CORS is available.
      // Never execute a response as code in this fallback and never repeat POST.
      if(typeof fetch==='function'){
        fetch(receiptUrl,{method:'GET',mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer'})
          .then(r=>{if(!r.ok)throw Error('http');return r.text();})
          .then(text=>{if(!current())return;const prefix=name+'(';const value=text.trim();
            if(!value.startsWith(prefix)||!value.endsWith(');')){note('fetch-unexpected-response');return;}
            try{accept(JSON.parse(value.slice(prefix.length,-2)),'fetch');}catch(_){note('fetch-invalid-json');}
          }).catch(()=>{if(current())note('fetch-blocked');});
      }
      pollScript=document.createElement('script');
      pollScript.referrerPolicy='no-referrer';
      pollScript.async=true;
      pollScript.src=receiptUrl;
      pollScript.onerror=()=>{if(current())note('jsonp-load-error');};
      pollScript.onload=()=>{if(current())note('jsonp-loaded');};
      pollExpiry=setTimeout(retry,5000);
      try{document.head.append(pollScript);}catch(_){retry();}
    }
    function pending(e){e.preventDefault();e.returnValue='';}
    function receive(e){
      if(!/^https:\/\/(?:script\.google\.com|script\.googleusercontent\.com|[a-z0-9-]+-script\.googleusercontent\.com)$/.test(e.origin))return;
      // Apps Script uses a nested sandbox iframe. Accept only descendants of our request frame.
      try{
        let source=e.source,matched=false;
        for(let i=0;source&&i<8;i++){
          if(source===frame.contentWindow){matched=true;break;}
          const parent=source.parent;if(parent===source)break;source=parent;
        }
        if(!matched)return;
      }catch(_){return;}
      const m=e.data;
      if(!m||m.type!=='portfolio-contact-result'||m.nonce!==nonce||typeof m.ok!=='boolean')return;
      note('iframe-confirmation');finish(null,{ok:m.ok,rate:m.rate===true});
    }
    window.addEventListener('message',receive);
    window.addEventListener('beforeunload',pending);
    timer=setTimeout(()=>finish(Error('delivery confirmation timeout')),25000);
    try{document.body.append(frame,post);post.submit();note('post-dispatched');pollTimer=setTimeout(pollReceipt,1400);}catch(e){finish(e);}
  });
}
function mirrorDraft(form){
  const key='portfolio.mirror.inquiry.draft.v1',names=['company','email','task'];
  const read=()=>{try{const raw=sessionStorage.getItem(key);if(!raw)return {available:true,data:null};const data=JSON.parse(raw);if(Date.now()-data.at>7200000){sessionStorage.removeItem(key);return {available:true,data:null}}return {available:true,data}}catch(_){return {available:false,data:null}}};
  const restore=(clearMissing=false)=>{const {available,data}=read();if(data){for(const name of names)form.elements[name].value=typeof data[name]==='string'?data[name]:'';}else if(available&&clearMissing)form.reset();};
  const save=()=>{try{const data={at:Date.now()};for(const name of names)data[name]=form.elements[name].value;if(names.some(name=>data[name]))sessionStorage.setItem(key,JSON.stringify(data));else sessionStorage.removeItem(key);}catch(_){}};
  const clear=()=>{try{sessionStorage.removeItem(key)}catch(_){}};
  restore();
  form.addEventListener('input',save);
  window.addEventListener('pageshow',e=>{if(e.persisted)restore(true);});
  return clear;
}

  const asset = (id, width = 1500) => `https://images.unsplash.com/${id}?w=${width}&q=85`;
  // Only galleries with original portfolio assets are public; draft galleries remain in site.json.
  const names = ['lighting','home-electricals','electrical-equipment','kids-dress','underwear','shoes-bags','wear','jewelry','beauty','electronics','consumer-electronics','food','decor-packaging','tools','mechanical'];
  // Service sample galleries are retained in the editable data but not publicly accessible.
  const services = [];
  const slugs = {"lighting":"lighting-retouching","home-electricals":"home-electricals-retouching","electrical-equipment":"electrical-equipment-retouching","kids-dress":"kidswear-retouching","underwear":"lingerie-retouching","shoes-bags":"shoes-bags-retouching","wear":"fashion-retouching","jewelry":"jewelry-retouching","beauty":"cosmetics-retouching","electronics":"electronics-retouching","consumer-electronics":"consumer-electronics-retouching","food":"food-retouching","decor-packaging":"decor-packaging-retouching","tools":"tools-retouching","mechanical":"industrial-components-retouching"};
  const pageLanguage = document.body.dataset.language || 'EN';
  const categoryPath = (id,language=pageLanguage)=>""+(language==='RU'?'/ru/':slugs[id]?'/':'/en/')+(slugs[id]?slugs[id]+'/':'');
  const legacy = location.hash.match(/^#category\/([a-z-]+)$/);
  if(legacy && names.includes(legacy[1])){location.replace(categoryPath(legacy[1]));return;}
  const media = {
    mechanical:["/uploads/industrial-components/TECH01.webp","/uploads/industrial-components/TECH02.webp","/uploads/industrial-components/TECH03.webp","/uploads/industrial-components/TECH04.webp","/uploads/industrial-components/TECH05.webp","/uploads/industrial-components/TECH06_01.webp","/uploads/industrial-components/TECH06_02.webp","/uploads/industrial-components/TECH06_03.webp","/uploads/industrial-components/TECH06_04.webp","/uploads/industrial-components/TECH06_05.webp"],
    tools:["/uploads/tools/IN01.webp","/uploads/tools/IN02.webp","/uploads/tools/IN03.webp","/uploads/tools/IN04.webp","/uploads/tools/IN05.webp","/uploads/tools/IN06.webp","/uploads/tools/IN07.webp"],
    "decor-packaging":["/uploads/decor-packaging/DC01.webp","/uploads/decor-packaging/DC02.webp","/uploads/decor-packaging/DC03.webp","/uploads/decor-packaging/DC04.webp","/uploads/decor-packaging/DC05.webp","/uploads/decor-packaging/DC06.webp","/uploads/decor-packaging/DC07.webp","/uploads/decor-packaging/DC08.webp","/uploads/decor-packaging/DC09.webp"],
    food:["/uploads/food/F01.webp","/uploads/food/F02.webp","/uploads/food/F03_01.webp","/uploads/food/F03_04.webp","/uploads/food/F05.webp","/uploads/food/F06.webp"],
    lighting:['photo-1540932239986-30128078f3c5','photo-1507473885765-e6ed057f782c','photo-1600607687939-ce8a6c25118c','photo-1542728928-1413d1894ed1','photo-1600210492486-724fe5c67fb0','photo-1600607687920-4e2a09cf159d'],
    jewelry:['photo-1483985988355-763728e1935b'],
    'kids-dress':['photo-1529139574466-a303027c1d8b'],
    underwear:['photo-1515886657613-9f3515b0c78f'],
    'shoes-bags':['photo-1547949003-9792a18a2601'],
    wear:['photo-1551232864-3f0890e580d9'],
    beauty:['photo-1608248543803-ba4f8c70ae0b','photo-1596462502278-27bfdc403348','photo-1570172619644-dfd03ed5d881','photo-1556228720-195a672e8a03','photo-1620916566398-39f1143ab7be','photo-1611930022073-b7a4ba5fcccd'],
    electronics:['photo-1498049794561-7780e7231661','photo-1523275335684-37898b6baf30','photo-1505740420928-5e560c06d30e','photo-1512499617640-c74ae3a79d37','photo-1517336714731-489689fd1ca8','photo-1583394838336-acd977736f90'],
    home:['photo-1600607687920-4e2a09cf159d','photo-1555041469-a586c61ea9bc','photo-1600210492486-724fe5c67fb0','photo-1513506003901-1e6a229e2d15','photo-1578749556568-bc2c40e68b61','photo-1490312278390-ab64016e0aa9'],
    industrial:['photo-1581092160607-ee22621dd758','photo-1504917595217-d4dc5ebe6122','photo-1581091226825-a6a2a5aee158','photo-1565514020179-026b92b84bb6','photo-1532094349884-543bc11b234d','photo-1581092580497-e0d23cbdf1dc']
  };
  // Demonstration images only: not represented as Marina's completed projects.
  // Replace these IDs with original project files before publishing the portfolio.
  const serviceMedia = {
    video:['photo-1523275335684-37898b6baf30','photo-1505740420928-5e560c06d30e','photo-1608248543803-ba4f8c70ae0b','photo-1512499617640-c74ae3a79d37','photo-1542291026-7eec264c27ff','photo-1540932239986-30128078f3c5'],
    videoGeneration:['photo-1518709268805-4e9042af9f23','photo-1485846234645-a62644f84728','photo-1519608487953-e999c86e7455','photo-1520639888713-7851133b1ed0','photo-1483985988355-763728e1935b','photo-1531297484001-80022131f5a1'],
    infographics:['photo-1523275335684-37898b6baf30','photo-1608248543803-ba4f8c70ae0b','photo-1505740420928-5e560c06d30e','photo-1542291026-7eec264c27ff','photo-1583394838336-acd977736f90','photo-1498049794561-7780e7231661'],
    photoGeneration:['photo-1497366754035-f200968a6e72','photo-1600607687920-4e2a09cf159d','photo-1500530855697-b586d89ba3ee','photo-1518709268805-4e9042af9f23','photo-1515886657613-9f3515b0c78f','photo-1540932239986-30128078f3c5'],
    layout:['photo-1544947950-fa07a98d237f','photo-1513542789411-b6a5d4f31634','photo-1506784983877-45594efa4cbe','photo-1455390582262-044cdead277a','photo-1524578271613-d550eacf6090','photo-1545235617-9465d2a55698']
  };
  // To show real playable clips, put the files in public/media and set an URL below.
  const serviceVideos = { video: null, videoGeneration: null };
  const serviceSpecs = {
    RU: {
      video:['Видео для карточек товара','Детали в движении','Ролики для рекламы'],
      videoGeneration:['Анимированные сцены','Движение камеры','Вертикальные форматы'],
      infographics:['Карточки маркетплейсов','Размеры и материалы','Преимущества товара'],
      photoGeneration:['Предметные композиции','Смена окружения','Рекламные образы'],
      layout:['Фотокниги и альбомы','Календари','Макеты для печати']
    },
    EN: {
      video:['Product showcase videos','Motion details','Campaign edits'],
      videoGeneration:['Animated scenes','Camera motion','Vertical formats'],
      infographics:['Marketplace product cards','Sizes and materials','Product highlights'],
      photoGeneration:['Product compositions','New environments','Campaign visuals'],
      layout:['Photo books and albums','Calendars','Print-ready layouts']
    },
    TH: {
      video:['วิดีโอสินค้า','รายละเอียดการเคลื่อนไหว','วิดีโอโฆษณา'],
      videoGeneration:['ฉากเคลื่อนไหว','การเคลื่อนกล้อง','วิดีโอแนวตั้ง'],
      infographics:['การ์ดสินค้า','ขนาดและวัสดุ','จุดเด่นสินค้า'],
      photoGeneration:['ภาพจัดองค์ประกอบ','เปลี่ยนฉากสินค้า','ภาพโฆษณา'],
      layout:['อัลบั้มภาพ','ปฏิทิน','งานออกแบบสิ่งพิมพ์']
    }
  };
  const I18N = {
    RU: {
      menu:'МЕНЮ',portfolio:'ПОРТФОЛИО',about:'ОБО МНЕ',contacts:'КОНТАКТЫ',
      heroTop:'PRODUCT RETOUCHING · ART DIRECTION',heroTitle:'Опыт, который виден в деталях.',heroSub:'ПРЕДМЕТНАЯ РЕТУШЬ ДЛЯ БРЕНДОВ И ПРОИЗВОДИТЕЛЕЙ ПО ВСЕМУ МИРУ',
      statsKicker:'ОПЫТ И РЕЗУЛЬТАТЫ',statsTitle:'Точность, проверенная временем',statYears:'лет в фотографии и ретуши',statPhotos:'обработанных фотографий',statQuality:'Персональный контроль качества',comingData:'цифра будет добавлена позже',
      portfolioKicker:'ИЗБРАННЫЕ НАПРАВЛЕНИЯ',portfolioTitle:'Портфолио',portfolioDesc:'Каждое направление — отдельный мир фактур, форм, света и деталей.',viewWork:'СМОТРЕТЬ РАБОТЫ',
      cat_lighting:'Люстры и светильники',cat_fashion:'Одежда и аксессуары',cat_jewelry:'Ювелирные изделия',cat_beauty:'Косметика и БАДы',cat_electronics:'Бытовая техника',cat_home:'Дом и декор',cat_industrial:'Инструменты и промышленные изделия',
      cat_lighting_desc:'Металл, стекло, свет и отражения',cat_fashion_desc:'Одежда, обувь, сумки, каталожная ретушь',cat_jewelry_desc:'Металл, камни и детали',cat_beauty_desc:'Бьюти-продукты, упаковка и детали',cat_electronics_desc:'Кухонная и бытовая техника',cat_home_desc:'Мебель, посуда, предметы интерьера',cat_industrial_desc:'Материалы, детали, конструкция',
      aboutKicker:'О МОЁМ ПОДХОДЕ',aboutHeadline:'Один контакт.<br>Единый стандарт.',aboutPara:'Вы работаете напрямую со мной — от обсуждения задачи до финального результата. Более 20 лет опыта в фотографии помогают мне понимать не только обработку, но и то, как изображение должно работать для бренда.',aboutFeature1:'Личная ответственность за каждый проект',aboutFeature2:'Единый визуальный стандарт для каталога',aboutFeature3:'Работа с крупными объёмами и масштабирование',aboutCta:'ОБСУДИТЬ СОТРУДНИЧЕСТВО',
      capKicker:'БОЛЬШЕ, ЧЕМ ОДНА ФОТОГРАФИЯ',capTitle:'Больше возможностей для вашего продукта',capSub:'Дополнительные форматы для каталогов, рекламы и маркетплейсов.',
      service_video:'Предметное видео',service_video_desc:'Товар в движении',service_videoGeneration:'Видеогенерация',service_videoGeneration_desc:'Новые сцены и движение',service_infographics:'Инфографика и карточки',service_infographics_desc:'Подача преимуществ товара',service_photoGeneration:'Фотогенерация',service_photoGeneration_desc:'Предмет в новых визуальных мирах',service_layout:'Вёрстка',service_layout_desc:'Альбомы, кружки, календари и полиграфия',
      contactKicker:'НАЧНЁМ ДИАЛОГ',contactTitle:'Расскажите<br>о вашем проекте.',contactDesc:'Расскажите немного о вашей задаче — обсудим подходящий формат сотрудничества.',contactNote:'Отправка сообщений пока не подключена. Можно подготовить и скопировать запрос.',formTask:'О проекте',formTaskPh:'Расскажите немного о вашей задаче...',formHint:'* Email и описание проекта обязательны.',formSend:'ПОДГОТОВИТЬ ЗАПРОС',formCopy:'СКОПИРОВАТЬ ТЕКСТ',other:'Другое',
      trustKicker:'ПОЧЕМУ СО МНОЙ РАБОТАЮТ',trustTitle:'За что меня ценят',trustLead:'Не только за красивую картинку. За внимание к задаче, предсказуемый результат и спокойный процесс работы.',trustOneTitle:'Понимаю изображение целиком',trustOneText:'20+ лет в фотографии помогают работать не только с пикселями, но и со светом, объёмом, отражениями и характером материала.',trustTwoTitle:'Всегда на связи лично',trustTwoText:'Мы обсуждаем задачи напрямую. Я отвечаю за решения, согласования и итоговый результат — без цепочки менеджеров.',trustThreeTitle:'Держу единый визуальный уровень',trustThreeText:'Для каталогов важна не одна эффектная фотография, а согласованность десятков и сотен кадров: цвет, фактура, фон и детализация.',trustFourTitle:'Работаю с разным масштабом',trustFourText:'От одного сложного рекламного изображения до объёмной товарной серии. Процесс и ресурсы подстраиваются под конкретный проект.',footerKicker:'ЕСТЬ ЗАДАЧА ПО РЕТУШИ?',footerTitle:'Давайте сделаем<br>её красивой.',footerCta:'ОБСУДИТЬ ПРОЕКТ',footerPersonLabel:'АВТОРСКАЯ РЕТУШЬ',footerFullName:'Марина Бердышева',footerRole:'Предметная ретушь для брендов и производителей по всему миру',footerPhoneLabel:'ТЕЛЕФОНЫ',footerRuPhone:'РОССИЯ · ЛИЧНЫЙ',footerThaiPhone:'ТАИЛАНД · НОМЕР УТОЧНЯЕТСЯ',footerSocialLabel:'СВЯЗАТЬСЯ',footerSocialHint:'Telegram: ссылка позже · Email: пока через форму',
      copyrightLine:'© 2026 Marina Berdysheva สงวนลิขสิทธิ์',legalNotice:'การใช้งาน คัดลอก หรือเผยแพร่ภาพถ่าย ข้อความ และองค์ประกอบการออกแบบเว็บไซต์ ต้องได้รับอนุญาตจากเจ้าของลิขสิทธิ์ ยกเว้นตามที่กฎหมายอนุญาต และต้องระบุลิงก์ต้นทางเมื่อได้รับอนุญาต',serviceKicker:'บริการเพิ่มเติม',serviceGalleryDesc:'ตัวอย่างรูปแบบการนำเสนอผลงาน จะเพิ่มผลงานจริงในภายหลัง',serviceGalleryDisclaimer:'ภาพเหล่านี้เป็นเพียงภาพตัวอย่าง ไม่ใช่ผลงานลูกค้า จะเปลี่ยนเป็นผลงานจริงและวิดีโอภายหลัง',serviceVideoPlaceholder:'ตัวอย่างวิดีโอจะปรากฏเมื่อเพิ่มไฟล์ผลงาน',serviceDemoLabel:'ตัวอย่างเลย์เอาต์',galleryInquiry:'พูดคุยเกี่ยวกับงาน ↗',galleryServicesBack:'← กลับสู่บริการอื่น ๆ',galleryServicesBack:'← КО ВСЕМ ВОЗМОЖНОСТЯМ',galleryKicker:'ПРЕДМЕТНАЯ РЕТУШЬ',galleryBack:'← КО ВСЕМ КАТЕГОРИЯМ',galleryDesc:'Примеры расположения фотографий. В финальной версии здесь будут работы из портфолио.',galleryText:'Детали создают разницу.',copyrightLine:'© 2026 Марина Бердышева. Все права защищены.',legalNotice:'Любое использование, копирование или распространение фотографий, текстов, подборок работ и элементов оформления сайта допускается с разрешения правообладателя, кроме случаев, предусмотренных законом. При согласованном использовании обязательна ссылка на источник — этот сайт.', serviceKicker:'ДОПОЛНИТЕЛЬНЫЕ ВОЗМОЖНОСТИ', serviceGalleryDesc:'Подборка примеров оформления и форматов. Реальные работы будут добавлены после подготовки портфолио.', serviceGalleryDisclaimer:'Сейчас здесь демонстрационные материалы — не выполненные заказы. Заменим их настоящими работами, видеороликами и макетами.', serviceVideoPlaceholder:'Здесь будет видео — добавим после подготовки работ', serviceDemoLabel:'ДЕМОНСТРАЦИЯ РАСКЛАДКИ', galleryInquiry:'ОБСУДИТЬ ПРОЕКТ ↗', toTop:'НАВЕРХ ↑',errorContact:'Укажите email, чтобы я могла ответить.',errorEmail:'Проверьте адрес электронной почты.',prepared:'Запрос подготовлен, но не отправлен: доставка пока не подключена.',copied:'Текст скопирован.',
      formCompany:'Название компании (необязательно)',
      formCompanyPh:'Название компании',
      errorTask:'Расскажите немного о вашем проекте.'
    },
    EN: {
      menu:'MENU',portfolio:'PORTFOLIO',about:'ABOUT',contacts:'CONTACT',heroTop:'PRODUCT RETOUCHING · ART DIRECTION',heroTitle:'Experience in every detail.',heroSub:'HIGH-END PRODUCT RETOUCHING FOR BRANDS WORLDWIDE',
      statsKicker:'EXPERIENCE & RESULTS',statsTitle:'Precision built over time',statYears:'years in photography & retouching',statPhotos:'retouched photographs',statQuality:'Personal quality control',comingData:'to be confirmed',
      portfolioKicker:'SELECTED CATEGORIES',portfolioTitle:'Portfolio',portfolioDesc:'Different objects, the same care for textures, lighting and detail.',viewWork:'VIEW PORTFOLIO ',
      cat_lighting:'Lighting & Chandeliers',cat_fashion:'Fashion & Accessories',cat_jewelry:'Jewelry',cat_beauty:'Beauty & Wellness',cat_electronics:'Household Appliances',cat_home:'Home & Living',cat_industrial:'Industrial & Tools',
      cat_lighting_desc:'Glass, metal, light and reflections',cat_fashion_desc:'Apparel, shoes, bags and lookbooks',cat_jewelry_desc:'Metals, gemstones and detail',cat_beauty_desc:'Skincare, packaging and wellness',cat_electronics_desc:'Kitchen and household appliances',cat_home_desc:'Furniture, tableware and décor',cat_industrial_desc:'Materials, construction and detail',
      aboutKicker:'HOW I WORK',aboutHeadline:'One contact.<br>One standard.',aboutPara:'Work directly with me from the first discussion to final delivery. Over 20 years of photographic experience informs every retouching decision — and how your images perform for your brand.',aboutFeature1:'Personal accountability for each project',aboutFeature2:'Consistent visual standards across catalogs',aboutFeature3:'Capacity for high-volume production',aboutCta:'DISCUSS A PROJECT ↗',
      capKicker:'BEYOND A SINGLE IMAGE',capTitle:'More ways to present your product',capSub:'Additional formats for e-commerce, campaigns and catalogs.',
      service_video:'Product Video',service_video_desc:'Bring the product into motion',service_videoGeneration:'AI Video Generation',service_videoGeneration_desc:'New scenes and movement',service_infographics:'Infographics & Product Cards',service_infographics_desc:'Communicate product benefits',service_photoGeneration:'AI Image Generation',service_photoGeneration_desc:'Creative environments for products',service_layout:'Layout & Print Design',service_layout_desc:'Albums, mugs, calendars & print',
      contactKicker:'GET IN TOUCH',contactTitle:'Tell me about<br>your project.',contactDesc:'Tell me a little about your project. We can find the right approach together.',contactNote:'Message delivery is not connected yet. You can prepare and copy a request.',formTask:'About the project',formTaskPh:'Tell me a little about your project...',formHint:'* Email and project details are required.',formSend:'PREPARE REQUEST',formCopy:'COPY MESSAGE',other:'Other',trustKicker:'WHY CLIENTS WORK WITH ME',trustTitle:'What clients value',trustLead:'Not just an attractive image, but careful attention to the brief, consistent results and an easy collaboration.',trustOneTitle:'I see the whole image',trustOneText:'Over 20 years in photography help me understand light, depth, reflections and materials — not just pixels.',trustTwoTitle:'Direct personal communication',trustTwoText:'You work with me directly. I remain responsible for decisions, feedback and final delivery.',trustThreeTitle:'Consistency across collections',trustThreeText:'A strong catalogue depends on coherent color, backgrounds, materials and finish — across every image.',trustFourTitle:'Flexible project capacity',trustFourText:'From one demanding hero image to a large product series, the workflow adapts to your project.',footerKicker:'HAVE A RETOUCHING PROJECT?',footerTitle:'Let’s make it<br>beautiful.',footerCta:'DISCUSS YOUR PROJECT',footerPersonLabel:'INDEPENDENT RETOUCHING',footerFullName:'Marina Berdysheva',footerRole:'High-end product retouching for brands and manufacturers worldwide',footerPhoneLabel:'PHONE',footerRuPhone:'RUSSIA · PERSONAL',footerThaiPhone:'THAILAND · NUMBER PENDING',footerSocialLabel:'CONNECT',footerSocialHint:'Telegram link pending · Email via the contact form for now',
      copyrightLine:'© 2026 Marina Berdysheva. All rights reserved.',legalNotice:'Use, copying or distribution of photographs, texts, portfolio selections or website design elements requires the copyright holder’s permission, except where permitted by law. Approved use must include a link to this website as the source.',serviceKicker:'ADDITIONAL CAPABILITIES',serviceGalleryDesc:'Preview of presentation formats. Actual portfolio pieces will be added as they are prepared.',serviceGalleryDisclaimer:'These are demonstration images, not completed client projects. They will be replaced with original work, videos and layouts.',serviceVideoPlaceholder:'Video preview will appear here once your work is ready',serviceDemoLabel:'LAYOUT PREVIEW',galleryInquiry:'DISCUSS A PROJECT ↗',galleryServicesBack:'← ALL CAPABILITIES',galleryKicker:'PRODUCT RETOUCHING',galleryBack:'← ALL CATEGORIES',galleryDesc:'Layout examples. Final galleries will feature actual portfolio work.',galleryText:'The difference is in the details.',toTop:'BACK TO TOP ↑',errorContact:'Please enter your email so I can reply.',errorEmail:'Please check the email address.',prepared:'Request prepared, not sent: message delivery is not connected yet.',copied:'Message copied.',
      formCompany:'Company name (optional)',
      formCompanyPh:'Company name',
      errorTask:'Please tell me a little about your project.'
    },
    TH: {
      menu:'เมนู',portfolio:'ผลงาน',about:'เกี่ยวกับฉัน',contacts:'ติดต่อ',heroTop:'PRODUCT RETOUCHING · ART DIRECTION',heroTitle:'ประสบการณ์ที่เห็นได้ในทุกรายละเอียด',heroSub:'รีทัชภาพสินค้าสำหรับแบรนด์ทั่วโลก',
      statsKicker:'ประสบการณ์และผลงาน',statsTitle:'ความประณีตจากประสบการณ์',statYears:'ปีในงานถ่ายภาพและรีทัช',statPhotos:'ภาพที่รีทัช',statQuality:'ตรวจสอบคุณภาพด้วยตนเอง',comingData:'รอยืนยันข้อมูล',
      portfolioKicker:'หมวดหมู่ผลงาน',portfolioTitle:'ผลงาน',portfolioDesc:'ใส่ใจพื้นผิว แสง รูปทรง และรายละเอียดของสินค้าทุกประเภท',viewWork:'ชมผลงาน',
      cat_lighting:'โคมไฟและแชนเดอเลียร์',cat_fashion:'แฟชั่นและเครื่องประดับ',cat_jewelry:'เครื่องประดับ',cat_beauty:'ความงามและสุขภาพ',cat_electronics:'เครื่องใช้ไฟฟ้าภายในบ้าน',cat_home:'บ้านและของตกแต่ง',cat_industrial:'เครื่องมือและอุตสาหกรรม',
      cat_lighting_desc:'แก้ว โลหะ แสงและเงาสะท้อน',cat_fashion_desc:'เสื้อผ้า รองเท้า กระเป๋า',cat_jewelry_desc:'โลหะ อัญมณี และรายละเอียด',cat_beauty_desc:'เครื่องสำอางและบรรจุภัณฑ์',cat_electronics_desc:'เครื่องใช้ไฟฟ้าในครัวและภายในบ้าน',cat_home_desc:'เฟอร์นิเจอร์ ภาชนะ และของตกแต่ง',cat_industrial_desc:'วัสดุ โครงสร้าง และรายละเอียด',
      aboutKicker:'แนวทางการทำงาน',aboutHeadline:'ติดต่อคนเดียว<br>คุณภาพมาตรฐานเดียว',aboutPara:'ติดต่อและทำงานกับฉันโดยตรงตั้งแต่เริ่มต้นจนส่งมอบงาน ด้วยประสบการณ์ถ่ายภาพมากกว่า 20 ปี ฉันเข้าใจความสำคัญของภาพต่อแบรนด์ของคุณ',aboutFeature1:'รับผิดชอบงานแต่ละโปรเจกต์ด้วยตนเอง',aboutFeature2:'คุณภาพภาพที่สม่ำเสมอทั้งแคตตาล็อก',aboutFeature3:'รองรับงานจำนวนมาก',aboutCta:'พูดคุยเกี่ยวกับโปรเจกต์ ↗',
      capKicker:'มากกว่าภาพนิ่ง',capTitle:'มากกว่าภาพสินค้า',capSub:'รูปแบบเพิ่มเติมสำหรับโฆษณาและอีคอมเมิร์ซ',
      service_video:'วิดีโอสินค้า',service_video_desc:'สินค้าที่เคลื่อนไหว',service_videoGeneration:'สร้างวิดีโอด้วย AI',service_videoGeneration_desc:'ฉากและการเคลื่อนไหวใหม่',service_infographics:'อินโฟกราฟิกและการ์ดสินค้า',service_infographics_desc:'สื่อสารจุดเด่นของสินค้า',service_photoGeneration:'สร้างภาพด้วย AI',service_photoGeneration_desc:'ภาพสินค้าในฉากใหม่',service_layout:'ออกแบบเลย์เอาต์',service_layout_desc:'อัลบั้ม แก้ว ปฏิทิน และงานพิมพ์',
      contactKicker:'ติดต่อเรา',contactTitle:'เล่าให้ฟัง<br>เกี่ยวกับโปรเจกต์ของคุณ',contactDesc:'เล่าให้ฟังสั้น ๆ เกี่ยวกับโปรเจกต์ของคุณ เพื่อหาแนวทางการทำงานร่วมกัน',contactNote:'ยังไม่เชื่อมต่อระบบส่งข้อความ คุณสามารถเตรียมและคัดลอกข้อความได้',formTask:'เกี่ยวกับโปรเจกต์',formTaskPh:'เล่าให้ฟังสั้น ๆ เกี่ยวกับโปรเจกต์ของคุณ...',formHint:'* กรุณาระบุอีเมลและรายละเอียดโปรเจกต์',formSend:'เตรียมข้อความ',formCopy:'คัดลอกข้อความ',other:'อื่น ๆ',trustKicker:'เหตุผลที่ร่วมงานกับฉัน',trustTitle:'สิ่งที่ลูกค้าให้ความสำคัญ',trustLead:'ไม่ใช่แค่ภาพสวย แต่ยังรวมถึงความเข้าใจในงาน คุณภาพที่สม่ำเสมอ และการสื่อสารที่ง่าย',trustOneTitle:'เข้าใจภาพในทุกมิติ',trustOneText:'ประสบการณ์ถ่ายภาพกว่า 20 ปีช่วยให้เข้าใจแสง มิติ พื้นผิว และเงาสะท้อน',trustTwoTitle:'สื่อสารโดยตรงกับฉัน',trustTwoText:'คุณพูดคุยและติดตามงานกับฉันโดยตรง ฉันรับผิดชอบการตัดสินใจและผลงานสุดท้าย',trustThreeTitle:'คุณภาพสม่ำเสมอทั้งคอลเลกชัน',trustThreeText:'ภาพจำนวนมากต้องมีโทนสี พื้นหลัง และรายละเอียดที่สอดคล้องกัน',trustFourTitle:'ยืดหยุ่นตามขนาดงาน',trustFourText:'ตั้งแต่ภาพโฆษณาที่ต้องใส่ใจเป็นพิเศษจนถึงงานแคตตาล็อกจำนวนมาก',footerKicker:'มีโปรเจกต์รีทัชใช่ไหม?',footerTitle:'มาทำให้ภาพ<br>สวยยิ่งขึ้น',footerCta:'พูดคุยเกี่ยวกับงาน',footerPersonLabel:'รีทัชภาพสินค้าโดยผู้เชี่ยวชาญ',footerFullName:'Marina Berdysheva',footerRole:'รีทัชภาพสินค้าสำหรับแบรนด์และผู้ผลิตทั่วโลก',footerPhoneLabel:'โทรศัพท์',footerRuPhone:'รัสเซีย · ส่วนตัว',footerThaiPhone:'ไทย · รอเพิ่มหมายเลข',footerSocialLabel:'ติดต่อ',footerSocialHint:'รอเพิ่มลิงก์ Telegram · อีเมลติดต่อผ่านแบบฟอร์มชั่วคราว',
      copyrightLine:'© 2026 Marina Berdysheva สงวนลิขสิทธิ์',legalNotice:'การใช้งาน คัดลอก หรือเผยแพร่ภาพถ่าย ข้อความ และองค์ประกอบการออกแบบเว็บไซต์ ต้องได้รับอนุญาตจากเจ้าของลิขสิทธิ์ ยกเว้นตามที่กฎหมายอนุญาต และต้องระบุลิงก์ต้นทางเมื่อได้รับอนุญาต',serviceKicker:'บริการเพิ่มเติม',serviceGalleryDesc:'ตัวอย่างรูปแบบการนำเสนอผลงาน จะเพิ่มผลงานจริงในภายหลัง',serviceGalleryDisclaimer:'ภาพเหล่านี้เป็นเพียงภาพตัวอย่าง ไม่ใช่ผลงานลูกค้า จะเปลี่ยนเป็นผลงานจริงและวิดีโอภายหลัง',serviceVideoPlaceholder:'ตัวอย่างวิดีโอจะปรากฏเมื่อเพิ่มไฟล์ผลงาน',serviceDemoLabel:'ตัวอย่างเลย์เอาต์',galleryInquiry:'พูดคุยเกี่ยวกับงาน ↗',galleryServicesBack:'← กลับสู่บริการอื่น ๆ',galleryKicker:'รีทัชภาพสินค้า',galleryBack:'← ทุกหมวดหมู่',galleryDesc:'ตัวอย่างการจัดภาพ จะเปลี่ยนเป็นผลงานจริงภายหลัง',galleryText:'ความแตกต่างอยู่ในรายละเอียด',copyrightLine:'© 2026 Marina Berdysheva สงวนลิขสิทธิ์',legalNotice:'การใช้ คัดลอก หรือเผยแพร่ภาพ ข้อความ และองค์ประกอบการออกแบบต้องได้รับอนุญาตจากเจ้าของสิทธิ์ ยกเว้นที่กฎหมายอนุญาต และต้องระบุลิงก์อ้างอิงเว็บไซต์นี้เมื่อได้รับอนุญาต',serviceKicker:'บริการเพิ่มเติม',serviceGalleryDesc:'ตัวอย่างรูปแบบการนำเสนอผลงาน จะเพิ่มผลงานจริงในภายหลัง',serviceGalleryDisclaimer:'ภาพเหล่านี้เป็นเพียงตัวอย่าง ไม่ใช่ผลงานลูกค้า จะเพิ่มวิดีโอและภาพผลงานจริงภายหลัง',serviceVideoPlaceholder:'เพิ่มตัวอย่างวิดีโอได้ภายหลัง',serviceDemoLabel:'ตัวอย่างการจัดวาง',galleryInquiry:'พูดคุยเกี่ยวกับงาน ↗',toTop:'กลับด้านบน ↑',errorContact:'กรุณากรอกอีเมลเพื่อติดต่อกลับ',errorEmail:'กรุณาตรวจสอบอีเมล',prepared:'เตรียมข้อความแล้ว แต่ยังไม่ได้ส่ง เนื่องจากยังไม่เชื่อมต่อระบบส่งข้อความ',copied:'คัดลอกเรียบร้อย',
      formCompany:'ชื่อบริษัท (ไม่บังคับ)',
      formCompanyPh:'ชื่อบริษัท',
      errorTask:'กรุณาเล่าเกี่ยวกับโปรเจกต์ของคุณ'
    }
  };
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  // User-editable data lives in public/content/site.json.
  const primaryHost=true;
  let pageRuntime=null;
  if(primaryHost&&!window.__PORTFOLIO_CONTENT__){try{pageRuntime=JSON.parse(document.getElementById('portfolio-runtime')?.textContent||'null');}catch(_){}}
  const staticPage=Boolean(pageRuntime);
  let editedContent=window.__PORTFOLIO_CONTENT__ || pageRuntime || null;
  if(!editedContent){try{const r=await fetch("/content/site.json",{cache:'no-store'});if(r.ok)editedContent=await r.json()}catch(_e){console.warn('Editable content not loaded; using preview fallbacks')}}
  // Responsive previews generated at build time. Original paths remain in data-photo.
  const scriptUrl=new URL(document.querySelector('script[src*="/site.js"]')?.src||'/site.js',location.href);
  const siteBase=scriptUrl.pathname.slice(0,scriptUrl.pathname.lastIndexOf('/'));
  let mediaManifest=pageRuntime?.media||{};
  if(!staticPage){try{const response=await fetch(new URL('content/media.json',scriptUrl));if(response.ok)mediaManifest=await response.json();}catch(_){}}
  const originalKey=src=>{try{const p=decodeURIComponent(new URL(src,location.href).pathname),i=p.indexOf('/uploads/');return i<0?'':p.slice(i);}catch(_){return '';}};
  function bindOriginalFallback(img){
    if(!img||img.dataset.fallbackBound)return;
    img.dataset.fallbackBound='1';
    const recover=()=>{
      const original=img.dataset.originalSrc;
      if(!original||img.dataset.originalTried==='1')return;
      img.dataset.originalTried='1';
      // Switch the complete responsive candidate list to the original.
      // Removing srcset first can leave WebKit selecting a failed old candidate.
      // Keep the same DOM node, so hero and gallery listeners remain intact.
      img.loading='eager';
      img.style.visibility='';
      img.srcset=original+' 1x';
      img.src=original;
      img.removeAttribute('sizes');
    };
    img.addEventListener('error',recover);
    img.addEventListener('load',()=>{img.style.visibility='';});
    if(img.getAttribute('src')&&img.complete&&!img.naturalWidth)recover();
  }
  function responsiveImage(img,src,sizes){
    if(!src)return;
    img.dataset.originalSrc=src;delete img.dataset.originalTried;img.style.visibility='';
    const m=mediaManifest[originalKey(src)];
    if(m&&m.variants?.length){img.width=m.width;img.height=m.height;img.sizes=sizes;img.srcset=m.variants.map(v=>siteBase+v.src+' '+v.width+'w').join(', ');img.src=siteBase+m.variants.at(-1).src;}
    else{img.removeAttribute('srcset');img.removeAttribute('sizes');img.src=src;}
    bindOriginalFallback(img);
  }
  const imageSizes=id=>id==='lighting'?'(max-width: 760px) 94vw, 90vw':id==='jewelry'?'(max-width: 599px) 94vw, 48vw':'(max-width: 599px) 94vw, (max-width: 1023px) 48vw, 48vw';
  // New category labels also work when site.json cannot be loaded.
  const categoryFallback = {"RU":{"cat_kids-dress":"Детская одежда","cat_kids-dress_desc":"Платья, комплекты и детали детской одежды","cat_underwear":"Нижнее бельё","cat_underwear_desc":"Фактура тканей, посадка и аккуратная ретушь","cat_shoes-bags":"Обувь и сумки","cat_shoes-bags_desc":"Кожа, фурнитура, материалы и форма","cat_wear":"Одежда","cat_wear_desc":"Одежда, ткани, силуэт и каталожная ретушь"},"EN":{"cat_kids-dress":"Kidswear","cat_kids-dress_desc":"Children’s clothing, dresses and fine details","cat_underwear":"Underwear & Lingerie","cat_underwear_desc":"Fabric texture, fit and refined finishing","cat_shoes-bags":"Shoes & Bags","cat_shoes-bags_desc":"Leather, hardware, materials and shape","cat_wear":"Clothing","cat_wear_desc":"Garments, textiles, silhouette and retouching"},"TH":{"cat_kids-dress":"เสื้อผ้าเด็ก","cat_kids-dress_desc":"ชุดเด็ก เดรสและรายละเอียดของเนื้อผ้า","cat_underwear":"ชุดชั้นใน","cat_underwear_desc":"เนื้อผ้า รูปทรงและการรีทัชอย่างประณีต","cat_shoes-bags":"รองเท้าและกระเป๋า","cat_shoes-bags_desc":"หนัง อะไหล่ วัสดุและรูปทรง","cat_wear":"เสื้อผ้า","cat_wear_desc":"เสื้อผ้า เนื้อผ้า รูปทรงและการรีทัช"}};
  for(const code of ['RU','EN','TH']) Object.assign(I18N[code], categoryFallback[code]);
  const heroLabels = {"EN":{"heroTop":"PRECISION / TEXTURE / LIGHT","heroTitle":"The art of detail.","heroSub":"HIGH-END PRODUCT RETOUCHING","heroPause":"Pause","heroPlay":"Play","heroSlide":"Slide","heroControls":"Slideshow controls"},"RU":{"heroTop":"ТОЧНОСТЬ / ФАКТУРА / СВЕТ","heroTitle":"Искусство деталей.","heroSub":"ПРОФЕССИОНАЛЬНАЯ ПРЕДМЕТНАЯ РЕТУШЬ","heroPause":"Пауза","heroPlay":"Пуск","heroSlide":"Слайд","heroControls":"Управление слайд-шоу"},"TH":{"heroTop":"ความแม่นยำ / พื้นผิว / แสง","heroTitle":"ศิลปะแห่งรายละเอียด","heroSub":"รีทัชภาพสินค้าระดับมืออาชีพ","heroPause":"หยุดชั่วคราว","heroPlay":"เล่น","heroSlide":"สไลด์","heroControls":"ควบคุมสไลด์โชว์"}};
  for(const code of ['RU','EN','TH']) Object.assign(I18N[code],heroLabels[code]);
  const profileLabels = {"EN":{"profileKicker":"ABOUT ME","profileName":"Marina Berdysheva","profileRole":"Commercial product retoucher","profileIntro":"I am a professional retoucher with over 20 years of experience in photography and retouching. I work with brands, manufacturers and production teams on commercial images — from catalogue series to advertising and interior photography.","profileSpecialty":"My particular area of expertise is lighting and chandeliers. For around eight years I have worked with complex glass, crystal, metal, reflections and light, adapting to evolving technical specifications and visual standards.","profileWorkflow":"I handle retouching and final quality control personally. When a project requires greater production capacity, my assistants help with clipping and other preparatory tasks. Every delivered image passes through my review.","profilePortrait":"Portrait","profileSocial":"Professional profiles","directContact":"Contact me directly","directEmail":"Email","footerContactLink":"CONTACT ME ↗"},"RU":{"profileKicker":"ОБО МНЕ","profileName":"Марина Бердышева","profileRole":"Ретушёр коммерческой предметной фотографии","profileIntro":"Я профессиональный ретушёр с опытом более 20 лет в фотографии и ретуши. Работаю с брендами, производителями и продакшнами: от серийных каталожных кадров до рекламных и интерьерных фотографий.","profileSpecialty":"Моя особая специализация — ретушь люстр и светильников. Около восьми лет работаю со сложным стеклом, хрусталём, металлом, отражениями и светом, адаптируясь к меняющимся техническим заданиям и визуальным стандартам.","profileWorkflow":"Ретушь и финальный контроль качества выполняю лично. При больших объёмах мои помощники подключаются к обтравке и подготовительным операциям. Каждая сдаваемая фотография проходит мою проверку.","profilePortrait":"Портрет","profileSocial":"Профессиональные профили","directContact":"Связаться напрямую","directEmail":"Почта","footerContactLink":"СВЯЗАТЬСЯ СО МНОЙ ↗"},"TH":{"profileKicker":"เกี่ยวกับฉัน","profileName":"Marina Berdysheva","profileRole":"ผู้เชี่ยวชาญด้านรีทัชภาพสินค้าเชิงพาณิชย์","profileIntro":"ฉันเป็นนักรีทัชมืออาชีพที่มีประสบการณ์ด้านการถ่ายภาพและรีทัชมากกว่า 20 ปี ทำงานร่วมกับแบรนด์ ผู้ผลิต และทีมโปรดักชัน ตั้งแต่ภาพแคตตาล็อกไปจนถึงภาพโฆษณาและภาพอินทีเรียร์","profileSpecialty":"ความเชี่ยวชาญเฉพาะทางของฉันคือการรีทัชโคมไฟและแชนเดอเลียร์ มีประสบการณ์ประมาณแปดปีในการทำงานกับแก้ว คริสตัล โลหะ แสงและเงาสะท้อน โดยปรับตามข้อกำหนดและมาตรฐานภาพของลูกค้า","profileWorkflow":"ฉันรีทัชและตรวจสอบคุณภาพขั้นสุดท้ายด้วยตนเอง สำหรับงานปริมาณมาก ผู้ช่วยจะช่วยตัดพื้นหลังและเตรียมไฟล์ ทุกภาพที่ส่งมอบผ่านการตรวจสอบของฉัน","profilePortrait":"ภาพถ่ายบุคคล","profileSocial":"โปรไฟล์มืออาชีพ","directContact":"ติดต่อโดยตรง","directEmail":"อีเมล","footerContactLink":"ติดต่อฉัน ↗"}};
  for(const code of ['RU','EN','TH'])Object.assign(I18N[code],profileLabels[code]);
  const electricalLabels={"RU":{"cat_home-electricals":"Электрика для дома","cat_home-electricals_desc":"Розетки, выключатели, трековое освещение и аксессуары","detail_home-electricals":"Предметная ретушь розеток, выключателей, электротехнических аксессуаров, трековых и встраиваемых светильников. Точная геометрия, отделка материалов, контролируемые отражения и реалистичное свечение.","seoCat_home-electricals":"Ретушь электротоваров для дома"},"EN":{"cat_home-electricals":"Home Electricals","cat_home-electricals_desc":"Switches, sockets, track lighting and accessories","detail_home-electricals":"Commercial product retouching for switches, sockets, electrical accessories, track and recessed lighting. Accurate geometry, material finishes, controlled reflections and realistic illumination.","seoCat_home-electricals":"Home electrical product photo retouching"},"TH":{"cat_home-electricals":"อุปกรณ์ไฟฟ้าภายในบ้าน","cat_home-electricals_desc":"สวิตช์ เต้ารับ ไฟราง และอุปกรณ์ไฟฟ้า","detail_home-electricals":"รีทัชภาพสินค้าอุปกรณ์ไฟฟ้า สวิตช์ เต้ารับ ไฟรางและโคมไฟฝังฝ้า เน้นรูปทรง พื้นผิว เงาสะท้อน และแสงที่สมจริง","seoCat_home-electricals":"รีทัชภาพสินค้าอุปกรณ์ไฟฟ้าภายในบ้าน"}};
  for(const code of ['RU','EN','TH']) Object.assign(I18N[code],electricalLabels[code]);
  const consumerElectronicsLabels={"EN":{"cat_consumer-electronics":"Electronics","cat_consumer-electronics_desc":"Computers, audio, gadgets and personal devices","detail_consumer-electronics":"Commercial electronics product photo retouching for manufacturers, online stores and catalogs: computers, peripherals, audio, wearable technology and personal devices. Accurate geometry, materials, lighting and product detail.","seoCat_consumer-electronics":"Electronics product photo retouching"},"RU":{"cat_consumer-electronics":"Электроника","cat_consumer-electronics_desc":"Компьютеры, аудио, гаджеты и персональные устройства","detail_consumer-electronics":"Коммерческая предметная ретушь электроники для производителей, интернет-магазинов и каталогов: компьютеры, периферия, аудиотехника, носимые и персональные устройства. Точная геометрия, фактуры, подсветка и детали.","seoCat_consumer-electronics":"Предметная ретушь электроники"},"TH":{"cat_consumer-electronics":"อุปกรณ์อิเล็กทรอนิกส์","cat_consumer-electronics_desc":"คอมพิวเตอร์ เครื่องเสียง แกดเจ็ต และอุปกรณ์ส่วนบุคคล","detail_consumer-electronics":"รีทัชภาพสินค้าอิเล็กทรอนิกส์สำหรับแบรนด์ ผู้ผลิต และแคตตาล็อก คอมพิวเตอร์ อุปกรณ์ต่อพ่วง เครื่องเสียง และอุปกรณ์ส่วนบุคคล เน้นรูปทรง วัสดุ แสง และรายละเอียด","seoCat_consumer-electronics":"รีทัชภาพสินค้าอิเล็กทรอนิกส์"}};
  for(const code of ['RU','EN','TH']) Object.assign(I18N[code],consumerElectronicsLabels[code]);
  const equipmentLabels={"EN":{"cat_electrical-equipment":"Electrical Equipment","cat_electrical-equipment_desc":"Lighting components, switches and installation equipment","detail_electrical-equipment":"Commercial photo retouching for electrical equipment manufacturers and distributors: LED bulbs, floodlights, protection and switching devices, installation boxes, power supplies and cable reels. Precise geometry, clean backgrounds, accurate materials and readable product details.","seoCat_electrical-equipment":"Electrical equipment photo retouching"},"RU":{"cat_electrical-equipment":"Электрика","cat_electrical-equipment_desc":"Лампы, коммутационные устройства и электромонтаж","detail_electrical-equipment":"Предметная ретушь электротехнической продукции для производителей и поставщиков: светодиодные лампы, прожекторы, защитные и коммутационные устройства, монтажные коробки, блоки питания и удлинители. Точная геометрия, чистый фон, достоверные материалы и читаемые детали.","seoCat_electrical-equipment":"Предметная ретушь электротехнической продукции"},"TH":{"cat_electrical-equipment":"อุปกรณ์ไฟฟ้า","cat_electrical-equipment_desc":"หลอดไฟ อุปกรณ์สวิตชิ่ง และอุปกรณ์ติดตั้งไฟฟ้า","detail_electrical-equipment":"รีทัชภาพสินค้าอุปกรณ์ไฟฟ้าสำหรับผู้ผลิตและผู้จัดจำหน่าย หลอดไฟ LED โคมไฟส่องสว่าง อุปกรณ์ป้องกันและสวิตชิ่ง กล่องติดตั้ง แหล่งจ่ายไฟ และปลั๊กพ่วง เน้นรูปทรง พื้นหลังสะอาด วัสดุและรายละเอียดที่ถูกต้อง","seoCat_electrical-equipment":"รีทัชภาพสินค้าอุปกรณ์ไฟฟ้า"}};
  for(const code of ['RU','EN','TH']) Object.assign(I18N[code],equipmentLabels[code]);
  const foodLabels={"EN":{"cat_food":"Food & Beverages","cat_food_desc":"Food, drinks, color and texture","detail_food":"Food and beverage photo retouching for brands, e-commerce, product catalogs and advertising. Desserts, bottled drinks and food products with natural textures, appetizing color and controlled glass reflections.","seoCat_food":"Food and beverage photo retouching"},"RU":{"cat_food":"Еда и напитки","cat_food_desc":"Еда, напитки, цвет и фактура","detail_food":"Предметная ретушь еды и напитков для брендов, интернет-магазинов, каталогов и рекламы: десерты, напитки в бутылках, натуральные фактуры, аппетитный цвет и контролируемые отражения стекла.","seoCat_food":"Ретушь еды и напитков"},"TH":{"cat_food":"อาหารและเครื่องดื่ม","cat_food_desc":"อาหาร เครื่องดื่ม สีและพื้นผิว","detail_food":"รีทัชภาพอาหารและเครื่องดื่มสำหรับแบรนด์ ร้านค้าออนไลน์ แคตตาล็อก และโฆษณา","seoCat_food":"รีทัชภาพอาหารและเครื่องดื่ม"}};
  for(const code of ['RU','EN','TH']) Object.assign(I18N[code],foodLabels[code]);
  const decorLabels={"EN":{"cat_decor-packaging":"Decor & Packaging","cat_decor-packaging_desc":"Decorative objects, gift boxes and packaging","detail_decor-packaging":"Commercial product photo retouching for decor and packaging brands, e-commerce and catalogues. Precise masking, controlled metallic reflections, accurate colours, clean backgrounds and consistent product presentation.","seoCat_decor-packaging":"Decor and packaging photo retouching"},"RU":{"cat_decor-packaging":"Декор и упаковка","cat_decor-packaging_desc":"Предметы декора, подарочные коробки и упаковка","detail_decor-packaging":"Предметная ретушь декора и упаковки для брендов, интернет-магазинов и каталогов. Точная обтравка, контролируемые отражения металла, достоверный цвет, чистый фон и единая подача продукции.","seoCat_decor-packaging":"Предметная ретушь декора и упаковки"},"TH":{"cat_decor-packaging":"ของตกแต่งและบรรจุภัณฑ์","cat_decor-packaging_desc":"ของตกแต่ง กล่องของขวัญ และบรรจุภัณฑ์","detail_decor-packaging":"รีทัชภาพสินค้าของตกแต่งและบรรจุภัณฑ์สำหรับแบรนด์ ร้านค้าออนไลน์ และแคตตาล็อก","seoCat_decor-packaging":"รีทัชภาพของตกแต่งและบรรจุภัณฑ์"}};
  for(const code of ['RU','EN','TH']) Object.assign(I18N[code],decorLabels[code]);
  const toolLabels={"EN":{"cat_tools":"Tools","cat_tools_desc":"Hand tools, equipment and technical details","detail_tools":"Commercial product photo retouching for hand tools and technical equipment. Clean backgrounds, accurate geometry, readable details and consistent material finishes.","seoCat_tools":"Tools and equipment photo retouching"},"RU":{"cat_tools":"Инструменты","cat_tools_desc":"Ручные инструменты, оборудование и технические детали","detail_tools":"Предметная ретушь ручных инструментов и технического оборудования. Чистый фон, точная геометрия, читаемые детали и согласованная передача материалов.","seoCat_tools":"Предметная ретушь инструментов и оборудования"},"TH":{"cat_tools":"เครื่องมือ","cat_tools_desc":"เครื่องมือช่าง อุปกรณ์ และรายละเอียด","detail_tools":"รีทัชภาพเครื่องมือช่างและอุปกรณ์ เน้นรูปทรง วัสดุและรายละเอียดที่ชัดเจน","seoCat_tools":"รีทัชภาพเครื่องมือและอุปกรณ์"}};
  for(const code of ['RU','EN','TH']) Object.assign(I18N[code],toolLabels[code]);
  const mechanicalLabels={"EN":{"cat_mechanical":"Industrial Components & Hardware","cat_mechanical_desc":"Machined metal, fittings and technical products","detail_mechanical":"Commercial product photo retouching for industrial component and hardware manufacturers, distributors and catalogues. Machined metal, plumbing fittings, heating products, door hardware and filters: controlled reflections, clean edges, accurate geometry and readable technical details.","seoCat_mechanical":"Industrial components and hardware photo retouching"},"RU":{"cat_mechanical":"Промышленные компоненты и фурнитура","cat_mechanical_desc":"Металлические детали, арматура и технические изделия","detail_mechanical":"Предметная ретушь промышленных компонентов и фурнитуры для производителей, поставщиков и каталогов. Металлические детали, сантехническая арматура, отопительные приборы, дверная фурнитура и фильтры: контролируемые отражения, чистые контуры, точная геометрия и читаемые технические детали.","seoCat_mechanical":"Предметная ретушь промышленных компонентов и фурнитуры"},"TH":{"cat_mechanical":"ชิ้นส่วนอุตสาหกรรมและฮาร์ดแวร์","cat_mechanical_desc":"ชิ้นส่วนโลหะ ข้อต่อ และผลิตภัณฑ์ทางเทคนิค","detail_mechanical":"รีทัชภาพชิ้นส่วนอุตสาหกรรมและฮาร์ดแวร์ เน้นรูปทรงที่แม่นยำ พื้นผิวโลหะและรายละเอียด","seoCat_mechanical":"รีทัชภาพชิ้นส่วนอุตสาหกรรมและฮาร์ดแวร์"}};
  for(const code of ['RU','EN','TH']) Object.assign(I18N[code],mechanicalLabels[code]);
  if(editedContent?.translations){for(const code of ['RU','EN','TH'])Object.assign(I18N[code],editedContent.translations[code]||{});}
  // Hero source files come from the static build's dedicated folder.
  const hero = document.querySelector('.hero--slideshow');
  const heroSlides = [...document.querySelectorAll('.hero__slide')];
  const heroDots = [...document.querySelectorAll('[data-hero-index]')];
  const heroPause = document.getElementById('hero-pause');
  const heroControls = document.querySelector('.hero__controls');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const boundedNumber = (value, fallback, min, max) => Number.isFinite(Number(value)) && value !== undefined && value !== null && value !== '' ? Math.max(min,Math.min(max,Number(value))) : fallback;
  const heroInterval = boundedNumber(editedContent?.hero?.intervalMs,12000,5000,60000);
  const heroFade = boundedNumber(editedContent?.hero?.transitionMs,1000,0,2000);
  hero?.style.setProperty('--hero-fade',heroFade+'ms');
  let heroIndex=0, heroTimer=null, heroPending=null;
  let heroPaused=motionPreference.matches, heroVisible=true;
  function heroControlLabels(){
    if(heroPause){
      const key=heroPaused?'heroPlay':'heroPause';
      heroPause.dataset.i18n=key;heroPause.textContent=tr(key);
    }
    heroControls?.setAttribute('aria-label',tr('heroControls'));
    heroDots.forEach((dot,i)=>dot.setAttribute('aria-label',tr('heroSlide')+' '+(i+1)));
  }
  function scheduleHero(){
    clearTimeout(heroTimer);heroTimer=null;
    if(heroSlides.length<2||heroPaused||document.hidden||!heroVisible)return;
    const next=(heroIndex+1)%heroSlides.length;const nextImage=heroSlides[next].querySelector('img');
    heroTimer=setTimeout(()=>{
      if(nextImage.dataset.heroSrc&&!nextImage.getAttribute('src')){heroPending=next;nextImage.loading='eager';responsiveImage(nextImage,nextImage.dataset.heroSrc,'100vw');return;}
      for(let step=1;step<heroSlides.length;step++){
        const n=(heroIndex+step)%heroSlides.length;
        const image=heroSlides[n].querySelector('img');
        if(image.complete&&image.naturalWidth){showHero(n);return;}
      }
      scheduleHero();
    },heroInterval);
  }
  function showHero(index){
    if(!heroSlides[index])return;
    const image=heroSlides[index].querySelector('img');
    if(image.dataset.heroSrc&&!image.getAttribute('src')){heroPending=index;image.loading='eager';responsiveImage(image,image.dataset.heroSrc,'100vw');return;}
    if(!image.complete){heroPending=index;return;}
    if(!image.naturalWidth){heroPending=null;scheduleHero();return;}
    heroPending=null;
    if(index!==heroIndex){
      heroSlides.forEach((slide,i)=>{
        slide.classList.toggle('is-previous',i===heroIndex);
        slide.classList.toggle('is-active',i===index);
      });
      heroIndex=index;
      hero.dataset.tone=heroSlides[index].dataset.tone;
      heroDots.forEach((dot,i)=>{
        dot.classList.toggle('is-active',i===index);
        if(i===index)dot.setAttribute('aria-current','true');else dot.removeAttribute('aria-current');
      });
    }
    scheduleHero();
  }
  function initHero(){
    if(heroSlides.length<2)return;
    heroPause.hidden=false;
    heroDots.forEach((dot,i)=>dot.addEventListener('click',()=>showHero(i)));
    heroPause.addEventListener('click',()=>{
      heroPaused=!heroPaused;heroControlLabels();scheduleHero();
    });
    heroSlides.forEach((slide,i)=>{
      const image=slide.querySelector('img');
      image.addEventListener('load',()=>{
        if(heroPending===i||!heroSlides[heroIndex].querySelector('img').naturalWidth)showHero(i);
      });
      image.addEventListener('error',()=>{
        if(heroPending===i){heroPending=null;scheduleHero();}
        if(i===heroIndex){
          const good=heroSlides.findIndex(s=>{const im=s.querySelector('img');return im.complete&&im.naturalWidth;});
          if(good>=0)showHero(good);
        }
      });
    });
    if(typeof IntersectionObserver==='function'){
      new IntersectionObserver(([entry])=>{heroVisible=entry.isIntersecting;scheduleHero();},{threshold:0.15}).observe(hero);
    }
    document.addEventListener('visibilitychange',scheduleHero);
    const motionChange=e=>{if(e.matches){heroPaused=true;heroControlLabels();scheduleHero();}};
    if(motionPreference.addEventListener)motionPreference.addEventListener('change',motionChange);
    else if(motionPreference.addListener)motionPreference.addListener(motionChange);
    if(!heroSlides[0].querySelector('img').naturalWidth){
      const good=heroSlides.findIndex(s=>{const im=s.querySelector('img');return im.complete&&im.naturalWidth;});
      if(good>=0)showHero(good);
    }
    heroControlLabels();scheduleHero();
  }
  // Editable category and capability covers.
  function applyCovers(language){
    for(const [key,base] of Object.entries(editedContent?.covers||{})){
      const url=editedContent?.coverLanguages?.[key]?.[language]||base;
      if(typeof url!=='string'||!url)continue;
      const [type,id]=key.split('/');
      if(type!=='category'&&type!=='service')continue;
      const el=document.querySelector(type==='category'?`[data-category="${id}"] img`:`[data-service="${id}"] img`);
      if(el && !el.closest('[data-localized-cover]')){el.style.visibility='';responsiveImage(el,url,'(max-width: 760px) 94vw, 50vw');}
    }
  }
  // The build controls the public language selector; all translation dictionaries remain available.
  const enabledLanguages = $$('.lang-switch').filter(el=>!el.hidden&&!el.disabled&&Object.hasOwn(I18N,el.dataset.lang)).map(el=>el.dataset.lang);
  const configuredDefaultLanguage = document.querySelector('.langs')?.dataset.defaultLang;
  const defaultLanguage = enabledLanguages.includes(configuredDefaultLanguage) ? configuredDefaultLanguage : (enabledLanguages[0] || 'EN');
  let lang = defaultLanguage;
  let preparedMessage = '';
  let contactDelivery=true, contactBusy=false;
  const deliveryLabels={"RU":{"formSend":"ОТПРАВИТЬ СООБЩЕНИЕ","contactNote":"Ваши контактные данные будут использованы для ответа на запрос.","footerSocialHint":"Напишите через форму обратной связи.","contactSent":"Спасибо! Ваш запрос получен.","contactFailed":"Не удалось подтвердить отправку. Ваш текст сохранён. Попробуйте позже.","contactSending":"ОТПРАВКА…","contactTooLong":"Проверьте длину полей: компания — до 200, сообщение — до 2000 символов.","contactRateLimit":"Слишком много запросов. Попробуйте позже или свяжитесь напрямую."},"EN":{"formSend":"SEND MESSAGE","contactNote":"Your contact details will be used to reply to your inquiry.","footerSocialHint":"Get in touch using the contact form.","contactSent":"Thank you! Your inquiry has been received.","contactFailed":"Delivery could not be confirmed. Your text is preserved. Please try again later.","contactSending":"SENDING…","contactTooLong":"Company name: up to 200 characters. Message: up to 2000 characters.","contactRateLimit":"Too many requests. Try again later or contact me directly."},"TH":{"formSend":"ส่งข้อความ","contactNote":"ข้อมูลติดต่อของคุณจะใช้เพื่อตอบกลับคำขอเท่านั้น","footerSocialHint":"ติดต่อผ่านแบบฟอร์ม","contactSent":"ขอบคุณค่ะ ได้รับข้อความของคุณแล้ว","contactFailed":"ไม่สามารถยืนยันการส่งได้ ข้อความยังอยู่ โปรดลองอีกครั้งในภายหลัง","contactSending":"กำลังส่ง…","contactTooLong":"ชื่อบริษัทไม่เกิน 200 ตัวอักษร และข้อความไม่เกิน 2000 ตัวอักษร","contactRateLimit":"กรุณารอไม่เกิน 30 วินาทีก่อนส่งข้อความอีกครั้ง"}};
  const tr = key => (contactDelivery ? deliveryLabels[lang]?.[key] : undefined) ?? I18N[lang][key] ?? I18N.EN[key] ?? key;
  function translate(next, rerender=true) {
    lang = enabledLanguages.includes(next) ? next : defaultLanguage;
    document.documentElement.lang = lang.toLowerCase();
    if(!staticPage)applyCovers(lang);
    $$('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n, val = tr(key);
      if (['aboutHeadline','contactTitle','footerTitle'].includes(key)) el.innerHTML = val;
      else el.textContent = val;
    });
    $$('[data-placeholder-i18n]').forEach(el => { el.placeholder = tr(el.dataset.placeholderI18n); });
    $$('.lang-switch').forEach(el=>{const active = el.dataset.lang===lang;el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));});
    heroControlLabels();
    const item = currentView(); if(item && rerender) renderGallery(item);
    preparedMessage='';$('#copy-request').style.display='none';
    $('#form-error').style.display='none';$('#form-success').style.display='none';
  }
  const menuToggle = $('#menu-toggle'), mainNav = $('#main-nav'), drop = $('#nav-dropdown'), trigger = $('#portfolio-trigger');
  const closeMenus = () => {mainNav.classList.remove('is-visible');menuToggle.setAttribute('aria-expanded','false');drop.classList.remove('is-open');trigger.setAttribute('aria-expanded','false')};
  menuToggle.addEventListener('click',()=>{const open=!mainNav.classList.contains('is-visible');mainNav.classList.toggle('is-visible',open);menuToggle.setAttribute('aria-expanded',String(open))});
  trigger.addEventListener('click',()=>{const open=!drop.classList.contains('is-open');drop.classList.toggle('is-open',open);trigger.setAttribute('aria-expanded',String(open))});
  $$('.main-nav a').forEach(el=>el.addEventListener('click',closeMenus));
  // Language links are real indexable pages; preserve the current category.
  document.addEventListener('click', e=>{if(!drop.contains(e.target)) {drop.classList.remove('is-open');trigger.setAttribute('aria-expanded','false')}});
  const header = $('#site-header'), home = $('#home-view'), gallery = $('#gallery-view');
  // The same gallery component supports product categories and creative services.
  const currentView = () => {const id=document.body.dataset.category;return names.includes(id)?{type:'category',id}:null;};
  // Coarse attribution only, never raw referrer URLs or personal identifiers.
  const channels=['direct','organic_search','linkedin','behance','instagram','facebook','email','whatsapp','telegram','paid_search','marketplace','referral','other'];
  function attribution(){
    const q=new URLSearchParams(location.search),source=(q.get('utm_source')||'').toLowerCase(),medium=(q.get('utm_medium')||'').toLowerCase();
    let host='';try{host=new URL(document.referrer).hostname.toLowerCase();}catch(_){}
    let channel='direct';
    if(source||medium){if(['cpc','ppc','paid_search'].includes(medium))channel='paid_search';else if(['google','bing','duckduckgo'].includes(source))channel='organic_search';else if(channels.includes(source)&&source!=='direct')channel=source;else if(medium==='email')channel='email';else channel='other';}
    else if(host&&!['berdysheva.com','marina.berdysheva.com',location.hostname].includes(host)){if(/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com)$/.test(host))channel='organic_search';else if(/(^|\.)linkedin\.com$/.test(host))channel='linkedin';else if(/(^|\.)behance\.net$/.test(host))channel='behance';else if(/(^|\.)instagram\.com$/.test(host))channel='instagram';else channel='referral';}
    // Keep cross-page attribution only with optional analytics consent.
    try{if(window.portfolioAnalytics?.isAllowed()){const previous=sessionStorage.getItem('portfolio.channel');if(channel==='direct'&&channels.includes(previous))channel=previous;sessionStorage.setItem('portfolio.channel',channel);}else sessionStorage.removeItem('portfolio.channel');}catch(_){}
    return channel;
  }
  let acquisitionChannel=attribution(),pageEventSent=false;
  window.addEventListener('portfolio:analytics-consent',()=>{acquisitionChannel=attribution();if(window.portfolioAnalytics?.isAllowed())track('page_view');});
  function track(event,detail=''){
    return; // No Cloudflare Analytics endpoint on GitHub Pages.
    if(!window.portfolioAnalytics?.isAllowed())return;
    if(event==='page_view'){if(pageEventSent)return;pageEventSent=true;}
    const category=currentView()?.id||'home';
    const payload=JSON.stringify({event,category,language:lang,detail,channel:acquisitionChannel});
    window.portfolioAnalytics?.track(event,{category,language:lang,detail,channel:acquisitionChannel});
    try{if(navigator.sendBeacon && navigator.sendBeacon('/api/analytics',new Blob([payload],{type:'application/json'})))return;fetch('/api/analytics',{method:'POST',headers:{'Content-Type':'application/json'},body:payload,keepalive:true}).catch(()=>{});}catch(_){}
  }
  const galleryTypes = ['wide','regular','regular','tall','text-tile','wide','regular','regular','wide','regular','tall','regular'];
  function galleryImage(photo, title, index, kind) {
    const safeTitle=title.replace(/"/g,'&quot;');
    const img=asset(photo,1250);
    return `<button class="gallery-item ${kind==='regular'?'':kind}" type="button" data-photo="${photo}" aria-label="${safeTitle}: ${index+1}"><img src="${img}" loading="lazy" alt="${safeTitle}: ${index+1}" /><span class="gallery-item__label">${tr('serviceDemoLabel')}</span></button>`;
  }
  function renderGallery(view) {
    if(!view) return;
    const {type,id}=view, isService=type==='service';
    const title=tr(isService?'service_'+id:'cat_'+id);
    const sub=tr(isService?'service_'+id+'_desc':'cat_'+id+'_desc');
    const list=isService?serviceMedia[id]:media[id];
    $('#gallery-title').textContent=isService?title:(I18N[lang]?.['seoH1_'+id]||(!isService&&lang==='EN'?title+' Retouching':title));
    $('#gallery-kicker').textContent=tr(isService?'serviceKicker':'galleryKicker');
    $('#gallery-desc').textContent=isService?sub+'. '+tr('serviceGalleryDesc'):tr('detail_'+id);
    const tags=$('#gallery-tags');
    tags.innerHTML='';
    if(isService){
      (serviceSpecs[lang][id]||[]).forEach(label=>{const badge=document.createElement('span');badge.textContent=label;tags.append(badge)});
    }
    const back=$('#gallery-back');
    back.href=categoryPath('',lang)+'#portfolio';
    back.textContent=tr(isService?'galleryServicesBack':'galleryBack');
    $('#gallery-endnote').hidden=true;
    let items=[];
    if(isService){
      if(id==='video'||id==='videoGeneration'){
        const videoSrc=serviceVideos[id];
        items.push(videoSrc
          ? `<div class="gallery-item gallery-video-slot wide"><video src="${videoSrc}" controls playsinline muted loop preload="metadata"></video></div>`
          : `<div class="gallery-item gallery-video-placeholder wide"><div class="gallery-video-placeholder__mark" aria-hidden="true">▷</div><span>${tr('serviceVideoPlaceholder')}</span></div>`
        );
      }else{
        items.push(`<div class="gallery-item gallery-service-intro wide"><span class="gallery-service-intro__eyebrow">${tr('serviceKicker')}</span><strong>${title}</strong><p>${sub}</p><small>${tr('serviceDemoLabel')}</small></div>`);
      }
    }
    const customEntries=editedContent?.galleries?.[`${type}/${id}`];
    // Select the authored image for this language; default to the original source (EN).
    const custom=Array.isArray(customEntries)
      ? customEntries.map(entry=>entry.srcByLanguage?.[lang] ? {...entry,src:entry.srcByLanguage[lang]} : entry)
      : customEntries;
    if(Array.isArray(custom) && custom.length){
      for(const [i,entry] of custom.entries()){
        if(entry.type==='text'){
          const text=document.createElement('span');text.textContent=entry.text?.[lang]||entry.text?.RU||'';
          items.push(`<div class="gallery-item text-tile" data-text-index="${i}"></div>`);
          continue;
        }
        if(entry.type==='video'){
          items.push(`<div class="gallery-item gallery-video-slot" data-video-index="${i}"></div>`);continue;
        }
        if(!entry.src)continue;
        const wide=entry.featured?' featured':'';
        items.push(`<button class="gallery-item fluid-item${wide}" type="button" data-edit-index="${i}" aria-label="Open image ${i+1}"><img loading="lazy" alt="" /></button>`);
      }
    }
    const grid = $('#gallery-grid');
    const editorialRows = !isService && Array.isArray(editedContent?.galleryRows?.[`${type}/${id}`]) ? editedContent.galleryRows[`${type}/${id}`] : null;
    grid.innerHTML=items.join('');
    const firstGalleryImage=grid.querySelector('.fluid-item img');
    if(firstGalleryImage){firstGalleryImage.loading='eager';firstGalleryImage.fetchPriority='high';}
    grid.classList.toggle('is-editorial-rows',Boolean(editorialRows && Array.isArray(custom) && custom.length));
    $('#gallery-grid').classList.toggle('is-service',isService);
    $('#gallery-grid').classList.toggle('is-lighting-presentation',type==='category'&&id==='lighting');
    // Keep sequential slide portfolios in their exact authored order.
    $('#gallery-grid').classList.toggle('is-sequential',type==='category'&&names.includes(id));
    if(Array.isArray(custom) && custom.length){
      for(const [i,entry] of custom.entries()){
        const btn=$(`#gallery-grid [data-edit-index="${i}"]`);
        if(btn){const img=btn.querySelector('img');img.alt=entry.alt?.[lang]||entry.alt?.EN||entry.alt?.RU||title;img.decoding='async';if(entry.width>0&&entry.height>0){img.width=entry.width;img.height=entry.height;}responsiveImage(img,entry.src,imageSizes(id));btn.setAttribute('aria-label',tr('galleryOpen')+' — '+img.alt);btn.dataset.photo=entry.src;}
        const tile=$(`#gallery-grid [data-text-index="${i}"]`);
        if(tile){const t=document.createElement('span');t.textContent=entry.text?.[lang]||entry.text?.RU||'';tile.append(t);}
        const video=$(`#gallery-grid [data-video-index="${i}"]`);
        if(video&&entry.src){const v=document.createElement('video');v.src=entry.src;v.controls=true;v.playsInline=true;v.preload='metadata';v.poster=entry.poster||'';video.append(v);}
      }
      if(grid.classList.contains('is-editorial-rows')) applyEditorialRows(grid, editorialRows);
      addMidInquiry(grid,custom.length);
      requestAnimationFrame(layoutFluidGrid);
      $('#gallery-grid').querySelectorAll('.fluid-item img').forEach(img=>img.addEventListener('load',layoutFluidGrid,{once:true}));
    }

    // Photos used in this prototype come from a stock image service.
    // The labels make that explicit, rather than implying they are client results.
    $('#gallery-grid').querySelectorAll('img').forEach(bindOriginalFallback);
  }
  function addMidInquiry(grid,count){
    if(count<20||grid.querySelector('.gallery-mid-inquiry'))return;
    const children=[...grid.children];let shown=0,target=null;
    for(const el of children){shown+=el.matches('.gallery-row')?el.querySelectorAll('[data-photo]').length:el.matches('[data-photo]')?1:0;if(shown>=12){target=el;break;}}
    if(!target)return;
    const block=document.createElement('div');block.className='gallery-mid-inquiry';
    const title=document.createElement('strong');title.textContent=tr('galleryMidTitle');const text=document.createElement('p');text.textContent=tr('galleryMidText');const link=document.createElement('a');link.href='#contact';link.dataset.cta='gallery-mid';link.className='category-contact';link.textContent=tr('galleryInquiry');block.append(title,text,link);target.after(block);
  }
  // Authored rows keep related products together. Ratio-weighted widths give
  // each image the same visual row height without cropping or a grey mat.
  function applyEditorialRows(grid, plan) {
    const items = [...grid.children];
    const byName = new Map();
    for(const item of items){
      const name = item.dataset.photo?.split('/').pop();
      if(name) byName.set(name,item);
    }
    const used = new Set();
    const fragment = document.createDocumentFragment();
    const appendRow = rowItems => {
      if(!rowItems.length) return;
      const row = document.createElement('div');
      row.className = 'gallery-row';
      row.dataset.count = String(rowItems.length);
      for(const item of rowItems){
        const img = item.querySelector('img');
        const updateRatio = () => {
          const ratio = img ? (img.naturalWidth && img.naturalHeight ? img.naturalWidth/img.naturalHeight : Number(img.getAttribute('width'))/Number(img.getAttribute('height'))) : 1;
          const safeRatio = Number.isFinite(ratio) && ratio > 0 ? ratio : 1;
          item.style.setProperty('--gallery-image-ratio', String(safeRatio));
          if(rowItems.length===1) row.classList.toggle('is-single-portrait',safeRatio<1);
        };
        updateRatio();
        if(img && !img.complete) img.addEventListener('load',updateRatio,{once:true});
        row.append(item);
        used.add(item);
      }
      fragment.append(row);
    };
    for(const group of plan){
      if(!Array.isArray(group)) continue;
      appendRow(group.map(name=>byName.get(name)).filter(item=>item&&!used.has(item)));
    }
    // New or unlisted images remain visible, in their original order.
    const rest = items.filter(item=>!used.has(item));
    let pending=[];
    const flush=()=>{appendRow(pending);pending=[]};
    for(const item of rest){
      if(item.classList.contains('featured') || !item.querySelector('img')) {flush();appendRow([item]);}
      else {pending.push(item);if(pending.length===3)flush();}
    }
    flush();
    grid.replaceChildren(fragment);
  }
  // Semi-automatic grid: intrinsic ratios determine height; featured photos occupy two columns.
  function layoutFluidGrid(){
    const grid=$('#gallery-grid');if(!grid||grid.classList.contains('is-lighting-presentation')||grid.classList.contains('is-editorial-rows'))return;
    grid.classList.add('is-fluid-ready');
    const style=getComputedStyle(grid);const gap=parseFloat(style.rowGap)||12;
    const row=10;const width=grid.clientWidth-(parseFloat(style.paddingLeft)||0)-(parseFloat(style.paddingRight)||0);
    const cols=matchMedia('(max-width:599px)').matches?1:matchMedia('(max-width:1023px)').matches?2:3;
    const cell=(width-gap*(cols-1))/cols;
    grid.querySelectorAll('.fluid-item').forEach(btn=>{
      const img=btn.querySelector('img');const two=btn.classList.contains('featured')&&cols>1;
      const w=two?2*cell+gap:cell;
      const ratio=img.naturalWidth&&img.naturalHeight?img.naturalWidth/img.naturalHeight:(Number(img.getAttribute('width'))/Number(img.getAttribute('height'))||1.25);
      const h=Math.min(1000,Math.max(95,w/ratio));
      btn.style.gridColumn=`span ${two?2:1}`;
      btn.style.height=`${h}px`;
      btn.style.gridRow=`span ${Math.ceil((h+gap)/(row+gap))}`;
    });
  }
  addEventListener('resize',()=>{if(currentView())layoutFluidGrid()},{passive:true});
  function route(){
    const view=currentView();home.hidden=!!view;gallery.hidden=!view;header.classList.toggle('in-gallery',!!view);
    closeMenus();updateHeader();
    if(location.hash && document.getElementById(location.hash.slice(1)))requestAnimationFrame(()=>document.getElementById(location.hash.slice(1)).scrollIntoView());
  }
  function updateHeader(){header.classList.toggle('is-solid',!!currentView()||window.scrollY>40)}
  addEventListener('hashchange',route);addEventListener('scroll',updateHeader,{passive:true});
  const contactSection=$('#contact'), mobileContact=$('.mobile-contact');
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{mobileContact.classList.toggle('is-obscured',entry.isIntersecting);},{threshold:0}).observe(contactSection);
  document.addEventListener('click',e=>{
    const link=e.target.closest('a');if(!link)return;
    if(link.hash==='#contact'&&link.pathname===location.pathname){track('contact_click',link.dataset.cta||'navigation');closeMenus();}
    else if(link.protocol==='mailto:')track('contact_click','email');
    else if(['t.me','telegram.me'].includes(link.hostname))track('contact_click','telegram');
    else if(['wa.me','api.whatsapp.com','www.whatsapp.com'].includes(link.hostname))track('contact_click','whatsapp');
  });
  let formStarted=false;
  $('#inquiry-form').addEventListener('focusin',()=>{if(!formStarted){formStarted=true;track('form_start');}});
  const milestones=new Set();
  addEventListener('scroll',()=>{if(!currentView())return;const grid=$('#gallery-grid');const ratio=(window.innerHeight-grid.getBoundingClientRect().top)/Math.max(1,grid.offsetHeight);for(const n of [25,50,75,100])if(ratio>=n/100&&!milestones.has(n)){milestones.add(n);track('gallery_depth',String(n));}},{passive:true});
  let previousFocus=null,activePhoto=-1,photos=[],touchStart=null;
  const stage=$('#lightbox-stage');
  const lb=$('#lightbox'), lbImage=$('#lightbox-img');
  async function openLightbox(imgId) {
    if(lb.hidden)previousFocus=document.activeElement;
    photos=$$('#gallery-grid [data-photo]');activePhoto=photos.findIndex(el=>el.dataset.photo===imgId);
    resetZoom();
    $('#lightbox-prev').disabled=activePhoto<=0;$('#lightbox-next').disabled=activePhoto<0||activePhoto>=photos.length-1;
    $('#lightbox-caption').textContent=(activePhoto+1)+' / '+photos.length;
    lb.hidden=false;document.body.classList.add('viewer-open');track('image_open');lb.style.background='rgba(28,28,28,.97)';lbImage.crossOrigin='anonymous';lbImage.src=/^(https?:|\/|data:)/.test(imgId)?imgId:asset(imgId,2000);
    lbImage.onload=()=>{
      try{
        const canvas=document.createElement('canvas');canvas.width=90;canvas.height=90;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(lbImage,0,0,90,90);
        const data=ctx.getImageData(0,0,90,90).data;const colors=[];
        for(let i=0;i<90;i+=6){for(const [x,y] of [[i,0],[i,89],[0,i],[89,i]]){const p=(y*90+x)*4;colors.push([data[p],data[p+1],data[p+2]])}}
        const mean=[0,1,2].map(c=>colors.reduce((a,v)=>a+v[c],0)/colors.length);
        const err=colors.reduce((sum,c)=>sum+Math.max(...c.map((v,i)=>Math.abs(v-mean[i]))),0)/colors.length;
        if(err<15){lb.style.background=`rgb(${mean.map(v=>Math.round(v)).join(',')})`;$('#lightbox-caption').style.background='#0009'}
      }catch(_e){/* external image CORS may block sampling; use neutral background */}
    };
    lbImage.alt=photos[activePhoto]?.querySelector('img')?.alt||tr('galleryOpen');$('#lightbox-close').focus();document.body.style.overflow='hidden';
  }
  function resetZoom(){stage.classList.remove('is-zoomed');stage.scrollTop=stage.scrollLeft=0;$('#lightbox-zoom').setAttribute('aria-pressed','false');$('#lightbox-zoom').textContent='+';}
  function closeLightbox(){lb.hidden=true;document.body.classList.remove('viewer-open');document.body.style.overflow='';lbImage.removeAttribute('src');resetZoom();previousFocus?.focus?.({preventScroll:true});}
  function stepPhoto(n){const next=photos[activePhoto+n];if(next)openLightbox(next.dataset.photo);}
  $('#lightbox-prev').addEventListener('click',()=>stepPhoto(-1));$('#lightbox-next').addEventListener('click',()=>stepPhoto(1));
  $('#lightbox-zoom').addEventListener('click',()=>{const zoomed=stage.classList.toggle('is-zoomed');$('#lightbox-zoom').setAttribute('aria-pressed',String(zoomed));$('#lightbox-zoom').textContent=zoomed?'−':'+';if(!zoomed)resetZoom();});
  stage.addEventListener('touchstart',e=>{touchStart=e.touches[0]?.clientX??null},{passive:true});stage.addEventListener('touchend',e=>{if(touchStart!==null&&!stage.classList.contains('is-zoomed')){const dx=(e.changedTouches[0]?.clientX??touchStart)-touchStart;if(Math.abs(dx)>60)stepPhoto(dx>0?-1:1);}touchStart=null;},{passive:true});
  document.addEventListener('keydown',e=>{if(lb.hidden)return;if(e.key==='ArrowLeft'&&!stage.classList.contains('is-zoomed')){e.preventDefault();stepPhoto(-1);}if(e.key==='ArrowRight'&&!stage.classList.contains('is-zoomed')){e.preventDefault();stepPhoto(1);}if(e.key==='Tab'){const controls=[...lb.querySelectorAll('button:not(:disabled)')];const first=controls[0],last=controls.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
  $('#gallery-grid').addEventListener('click',ev=>{const btn=ev.target.closest('[data-photo]');if(btn)openLightbox(btn.dataset.photo)});
  $('#lightbox-close').addEventListener('click',closeLightbox);
  lb.addEventListener('click',ev=>{if(ev.target===lb)closeLightbox()});
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){if(!lb.hidden)closeLightbox();closeMenus()}});
  const inquiryForm=$('#inquiry-form'), copyRequest=$('#copy-request');
  const clearMirrorDraft=mirrorDraft(inquiryForm);
  inquiryForm.addEventListener('input',()=>{
    preparedMessage='';copyRequest.style.display='none';
    $('#form-error').style.display='none';$('#form-success').style.display='none';
  });
  inquiryForm.addEventListener('submit',async event=>{
    event.preventDefault();if(contactBusy)return;const form=event.currentTarget;
    const company=form.elements.company.value.trim(),email=form.elements.email.value.trim(),task=form.elements.task.value.trim();
    const error=$('#form-error'),success=$('#form-success');error.style.display='none';success.style.display='none';
    preparedMessage='';copyRequest.style.display='none';
    let message='',invalidField=null;
    if(!email){message=tr('errorContact');invalidField=form.elements.email}
    else if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){message=tr('errorEmail');invalidField=form.elements.email}
    else if(!task){message=tr('errorTask');invalidField=form.elements.task}
    if(message){error.textContent=message;error.style.display='block';invalidField.focus();return}
    if(contactDelivery){
      if(company.length>200||email.length>254||task.length>2000){error.textContent=tr('contactTooLong');error.style.display='block';return}
      const website=form.elements.website.value;
      contactBusy=true;
      const button=form.querySelector('.send-button');
      const fields=[form.elements.company,form.elements.email,form.elements.task,button];
      fields.forEach(field=>field.disabled=true);button.textContent=tr('contactSending');
      try{
        const result=await sendMirrorInquiry({company,email,task,website},"https://script.google.com/macros/s/AKfycbxO2oh_wrzralDat6wYHMjpQnhGANFAxVwN1aPQUBKt9D73p5T-EqkrZ43dz-nxV5vs/exec");
        const response={ok:result.ok,status:result.rate?429:result.ok?200:502};
        if(response.status===429){track('form_error','rate_limit');error.textContent=tr('contactRateLimit');error.style.display='block';return}
        if(!response.ok||!result.ok)throw Error('delivery');
        track('form_success');form.reset();clearMirrorDraft();formStarted=false;success.textContent=tr('contactSent');success.style.display='block';
      }catch(_){track('form_error','delivery');error.textContent=tr('contactFailed');error.style.display='block'}
      finally{contactBusy=false;fields.forEach(field=>field.disabled=false);button.textContent=tr('formSend')}
      return;
    }
    preparedMessage=[`${tr('formCompanyPh')}: ${company||'—'}`,`Email: ${email}`,`${tr('formTask')}: ${task}`].join('\n');
    success.textContent=tr('prepared');success.style.display='block';copyRequest.style.display='block';
  });
  $('#copy-request').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(preparedMessage);$('#form-success').textContent=tr('copied')}
    catch(_e){const ta=document.createElement('textarea');ta.value=preparedMessage;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();$('#form-success').textContent=tr('copied')}
  });
  async function initContactDelivery(){
    contactDelivery=true;translate(lang,false);return; // Mirror inline delivery.
    try{
      const response=await fetch('/api/contact',{cache:'no-store'});
      if(!response.ok)return;
      const config=await response.json();
      if(!config.enabled)return;
      contactDelivery=true;translate(lang,false);
    }catch(_){/* Explicit demo mode remains visible when no delivery configuration exists. */}
  }
  // Avoid browser broken-image badges when demonstration URLs are offline.
  const bindImageFallbacks = root => root.querySelectorAll('img').forEach(bindOriginalFallback);
  bindImageFallbacks(document);
  function initNavigationWarmup(){
    const connection=navigator.connection;
    if(connection?.saveData||/^(slow-2g|2g)$/.test(connection?.effectiveType||''))return;
    const previews=pageRuntime?.navigation||{},warmed=new Set(),docs=new Set(),pending=new Set();let passiveCount=0;
    function target(link){if(!link||link.target==='_blank'||link.hasAttribute('download'))return null;const u=new URL(link.href,location.href);return u.origin===location.origin&&u.pathname!==location.pathname&&previews[u.pathname]?u:null;}
    function warm(u,intent){
      if(!u)return;
      const group=Array.isArray(previews[u.pathname])?previews[u.pathname]:[previews[u.pathname]];
      // Warm the entire first comparison row on intent, not just one member.
      for(const p of group){if(!p?.srcset||warmed.has(p.src)||warmed.size>=18)continue;if(!intent&&passiveCount>=6)break;if(!intent)passiveCount++;warmed.add(p.src);const im=new Image();im.decoding='async';im.fetchPriority=intent?'auto':'low';im.sizes=p.sizes;im.srcset=p.srcset;pending.add(im);im.onload=im.onerror=()=>pending.delete(im);im.src=p.src;}
      if(intent&&!docs.has(u.pathname)&&docs.size<8){docs.add(u.pathname);const hint=document.createElement('link');hint.rel='prefetch';hint.as='document';hint.href=u.href;document.head.append(hint);}
    }
    document.addEventListener('pointerover',event=>{if(event.pointerType==='mouse'||event.pointerType==='pen')warm(target(event.target.closest?.('a[href]')),true);},{passive:true});
    document.addEventListener('focusin',event=>warm(target(event.target.closest?.('a[href]')),true));
    document.addEventListener('pointerdown',event=>warm(target(event.target.closest?.('a[href]')),true),{passive:true});
    // Give touch devices a head start only on a few cards actually in view,
    // after the current page has loaded; never preload the entire portfolio.
    if(!currentView()&&'IntersectionObserver' in window){
      const start=()=>{let n=0;const observer=new IntersectionObserver(entries=>{for(const e of entries){if(!e.isIntersecting)continue;observer.unobserve(e.target);if(n>=3){observer.disconnect();break;}n++;warm(target(e.target),false);if(n>=3){observer.disconnect();break;}}},{threshold:0.35});document.querySelectorAll('#portfolio a.category-card').forEach(el=>observer.observe(el));};
      if(document.readyState==='complete')start();else addEventListener('load',start,{once:true});
    }
  }
  if(staticPage){
    initNavigationWarmup();
    // The browser already has the final image elements and responsive sources. Never replace them.
    translate(defaultLanguage,false);
    const initialView=currentView();
    if(initialView){
      const grid=$('#gallery-grid'),buttons=[...grid.querySelectorAll('[data-photo]')];
      if(grid.classList.contains('is-static-fluid'))layoutFluidGrid();
      addMidInquiry(grid,buttons.length);
    }
    route();if(!initialView)initHero();initContactDelivery();track('page_view');
  }else{
  translate(defaultLanguage);route();if(!currentView())initHero();initContactDelivery();track('page_view');
  }
  for(const el of $$('[data-label]'))el.setAttribute('aria-label',tr(el.dataset.label));
  $('#lightbox-zoom').setAttribute('aria-label',tr('galleryZoom'));
})();
