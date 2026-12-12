import type { UiLocale } from '../src';

/** Sample texts for the preview page only. Everything here is example data. */
export const samples: Record<UiLocale, {
  establishment: string;
  category: string;
  buttons: { post: string; map: string; cancel: string; remove: string; disabled: string; big: string };
  fields: { name: string; review: string; reviewHelp: string; reviewPlaceholder: string; blocked: string; blockedValue: string };
  ratingLabel: string;
  chatLabel: string;
  chat: [string, string, string];
  markers: [string, string, string, string];
}> = {
  fr: {
    establishment: 'Café du Jasmin (exemple)',
    category: 'Café · Tunis',
    buttons: {
      post: 'Publier l’avis',
      map: 'Voir sur la carte',
      cancel: 'Annuler',
      remove: 'Supprimer',
      disabled: 'Indisponible',
      big: 'Demander une visite',
    },
    fields: {
      name: 'Nom de l’établissement',
      review: 'Votre avis',
      reviewHelp: 'Dites ce qui vous a aidé ou gêné.',
      reviewPlaceholder: 'Par exemple : la rampe est large et facile à utiliser.',
      blocked: 'Merci de retirer les mots inappropriés avant de publier.',
      blockedValue: 'Texte refusé par le filtre (exemple)',
    },
    ratingLabel: 'Votre note',
    chatLabel: 'Conversation avec l’assistant',
    chat: [
      'Y a-t-il une rampe à l’entrée ?',
      'Oui, mais elle est un peu raide.',
      'Merci. J’ai noté : rampe présente, difficile à utiliser. Demandez au serveur si vous pouvez entrer avec un chien guide.',
    ],
    markers: ['Café exemple', 'Librairie exemple', 'Restaurant exemple', 'Musée exemple'],
  },
  ar: {
    establishment: 'مقهى الياسمين (مثال)',
    category: 'مقهى · تونس',
    buttons: {
      post: 'نشر الرأي',
      map: 'عرض على الخريطة',
      cancel: 'إلغاء',
      remove: 'حذف',
      disabled: 'غير متاح',
      big: 'طلب زيارة',
    },
    fields: {
      name: 'اسم المؤسسة',
      review: 'رأيك',
      reviewHelp: 'قل ما ساعدك أو أزعجك.',
      reviewPlaceholder: 'مثلاً: المنحدر واسع وسهل الاستعمال.',
      blocked: 'يرجى حذف الكلمات غير اللائقة قبل النشر.',
      blockedValue: 'نص رفضه المرشّح (مثال)',
    },
    ratingLabel: 'تقييمك',
    chatLabel: 'المحادثة مع المساعد',
    chat: [
      'هل يوجد منحدر عند المدخل؟',
      'نعم، لكنه حادّ بعض الشيء.',
      'شكرًا. سجّلت: يوجد منحدر لكنه صعب الاستعمال. اسأل النادل إن كان بإمكانك الدخول مع كلب مرشد.',
    ],
    markers: ['مقهى (مثال)', 'مكتبة (مثال)', 'مطعم (مثال)', 'متحف (مثال)'],
  },
  en: {
    establishment: 'Jasmine Café (sample)',
    category: 'Café · Tunis',
    buttons: {
      post: 'Post review',
      map: 'Show on map',
      cancel: 'Cancel',
      remove: 'Delete',
      disabled: 'Unavailable',
      big: 'Request a visit',
    },
    fields: {
      name: 'Establishment name',
      review: 'Your review',
      reviewHelp: 'Say what helped or bothered you.',
      reviewPlaceholder: 'For example: the ramp is wide and easy to use.',
      blocked: 'Please remove the inappropriate words before posting.',
      blockedValue: 'Text refused by the filter (sample)',
    },
    ratingLabel: 'Your rating',
    chatLabel: 'Conversation with the assistant',
    chat: [
      'Is there a ramp at the entrance?',
      'Yes, but it’s a bit steep.',
      'Thanks. I noted: ramp present, hard to use. Ask the waiter if you can come in with a guide dog.',
    ],
    markers: ['Sample café', 'Sample bookshop', 'Sample restaurant', 'Sample museum'],
  },
};
