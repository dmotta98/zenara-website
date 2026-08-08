export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

// Source: assets/important.png ("Información importante para tu tratamiento")
export const faqItems: FaqItem[] = [
  {
    id: "vigencia-cuponeras",
    question: "¿Cuánto duran las cuponeras?",
    answer:
      "4 sesiones: 2 meses. 6 sesiones: 2 meses. 10 sesiones: 3 meses. La vigencia busca ofrecer flexibilidad, manteniendo la continuidad recomendada para obtener mejores resultados durante el tratamiento.",
  },
  {
    id: "organizacion-sesiones",
    question: "¿Quién es responsable de organizar las sesiones?",
    answer:
      "La organización de las sesiones es responsabilidad del paciente. Una vez vencidas, las sesiones no utilizadas se consideran realizadas, salvo situaciones excepcionales previamente conversadas.",
  },
  {
    id: "reprogramar",
    question: "¿Puedo reprogramar una sesión?",
    answer:
      "Sí, avisando con 24 horas de anticipación. De lo contrario, la sesión se descontará de la cuponera (o podrá abonarse aparte para conservarla).",
  },
  {
    id: "puntualidad",
    question: "¿Qué pasa si llego tarde?",
    answer:
      "Sesiones de 30 minutos: se ruega llegar puntual. Sesiones de 50 y 80 minutos: se toleran hasta 10 minutos de demora. Pasado ese tiempo, la sesión finalizará en el horario originalmente agendado, para no afectar a los siguientes pacientes.",
  },
  {
    id: "uso-cuponera",
    question: "¿Puede usar mi cuponera otra persona?",
    answer:
      "Sí. La cuponera puede ser utilizada por vos o por la persona que elijas. Quien asista firmará la sesión correspondiente y esta será descontada de la cuponera.",
  },
  {
    id: "compromiso-zenara",
    question: "¿Qué pasa si Zenara reprograma una sesión?",
    answer:
      "Si por algún motivo debo reprogramar una sesión con menos de 24 horas de aviso, compensaré ese inconveniente agregando tiempo o un tratamiento complementario, según corresponda.",
  },
  {
    id: "como-reservar",
    question: "¿Cómo reservo un turno?",
    answer:
      "Desde la sección Turnos podés elegir día y horario disponible en el calendario. Si preferís coordinar por mensaje, también podés escribirnos desde Contacto.",
  },
  {
    id: "como-pagar",
    question: "¿Cómo puedo pagar?",
    answer:
      "Podés transferir a la cuenta indicada en la sección de pagos o abonar con Mercado Pago. Los datos completos están en Contacto.",
  },
];
