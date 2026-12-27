import { ArrowLeft, Mail } from 'lucide-react';
import Layout from './Layout';
import { legalPages } from '../data/legalPages';

const sections = {
  privacidad: [
    ['Alcance', 'Esta política aplica a tecnofusion.dev y a TecnoFusion Auth, en auth.tecnofusion.dev. Un producto vinculado puede informar prácticas adicionales en su propia política.'],
    ['Datos que usamos', 'Si nos escribís, usamos el correo y la información que decidas compartir para responder. Si iniciás sesión con Google en TecnoFusion Auth, Google comparte los datos identificativos que autorizás en su pantalla de consentimiento, como el nombre y el correo. TecnoFusion no recibe tu contraseña de Google.'],
    ['Para qué usamos los datos', 'Usamos los datos de identidad para autenticarte y gestionar el acceso a los servicios. Los datos técnicos de sesión y los registros operativos se usan para mantener el servicio, diagnosticar problemas y prevenir abusos.'],
    ['Proveedores y conservación', 'Google interviene en el inicio de sesión y Firebase presta servicios de infraestructura. Los datos se conservan mientras sean necesarios para prestar el servicio, responder consultas, cumplir obligaciones legales o atender incidentes.'],
    ['Tus derechos', 'Podés solicitar acceso, rectificación o supresión de tus datos por los canales indicados abajo. También podés revocar el acceso de TecnoFusion desde tu cuenta de Google. La revocación no elimina por sí sola los datos conservados por TecnoFusion.'],
  ],
  terminos: [
    ['Alcance', 'Estas condiciones rigen el uso de tecnofusion.dev y de TecnoFusion Auth en auth.tecnofusion.dev. Algunos productos o servicios contratados pueden tener condiciones específicas que se informan por separado.'],
    ['Cuenta y acceso', 'Para las funciones que requieren una cuenta, usá credenciales sobre las que tengas autorización y protegé tu sesión. Iniciar sesión con Google no te otorga permisos adicionales ni implica contratar un servicio. Avisanos si detectás un acceso no autorizado.'],
    ['Uso permitido', 'No uses el servicio para realizar actividades ilícitas, suplantar identidades, acceder a cuentas o recursos sin autorización ni interferir con el funcionamiento del sitio. Podemos restringir el acceso para proteger a las personas usuarias o al servicio.'],
    ['Contenido y disponibilidad', 'Las marcas, el código y los contenidos pertenecen a TecnoFusion o a sus titulares respectivos. Las licencias específicas de proyectos se indican en sus repositorios. El sitio puede tener interrupciones por mantenimiento o por fallas de terceros. Estas condiciones no limitan los derechos que reconoce la normativa aplicable.'],
    ['Privacidad', <>El tratamiento de datos se describe en la <a className="underline underline-offset-4" href={legalPages.privacidad.path}>Política de Privacidad</a>.</>],
  ],
};

export default function LegalPage({ page }) {
  const { title, description } = legalPages[page];

  return (
    <Layout>
      <article aria-labelledby="legal-title" className="mx-auto max-w-[76ch] px-4 pt-8 pb-4 md:px-6 md:pt-14">
        <a href="/#hero" className="inline-flex min-h-10 items-center gap-2 text-sm underline-offset-4 hover:underline">
          <ArrowLeft size={16} aria-hidden="true" /> Volver al inicio
        </a>
        <header className="pt-5 pb-7">
          <h1 id="legal-title" className="text-4xl leading-tight font-semibold tracking-tight md:text-5xl">{title}</h1>
          <p className="mt-3 text-lg text-[var(--tf-muted)]">{description}</p>
        </header>
        {sections[page].map(([heading, body]) => (
          <section key={heading} className="border-t border-[var(--tf-tile)] py-5">
            <h2 className="text-xl font-semibold">{heading}</h2>
            <p className="mt-2 leading-relaxed text-[var(--tf-muted)]">{body}</p>
          </section>
        ))}
        <section className="border-t border-[var(--tf-tile)] py-5">
          <h2 className="text-xl font-semibold">Contacto</h2>
          <p className="mt-2 text-[var(--tf-muted)]">Para consultas o solicitudes, escribinos a cualquiera de estos correos:</p>
          <ul className="mt-1">
            {['admin@tecnofusion.dev', 'tecnofusion.it@gmail.com'].map((email) => (
              <li key={email}>
                <a className="inline-flex min-h-10 items-center gap-2 underline underline-offset-4" href={`mailto:${email}`}>
                  <Mail size={16} aria-hidden="true" /> {email}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </article>
    </Layout>
  );
}