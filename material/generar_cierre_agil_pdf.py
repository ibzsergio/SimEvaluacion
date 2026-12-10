"""Genera el PDF de clase: Unidad 12 — Cierre ágil y presentación de resultados."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_JUSTIFY
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    CondPageBreak,
    ListFlowable,
    ListItem,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
    Image as RLImage,
)

ROOT = Path(__file__).resolve().parent
FIG = ROOT / "figuras-cierre-agil"
PDF = ROOT / "Unidad-12-Cierre-Agil-y-Presentacion-de-Resultados.pdf"
FONTS = Path(r"C:\Windows\Fonts")

NAVY = HexColor("#0f172a")
SLATE = HexColor("#334155")
MUTED = HexColor("#64748b")
ORANGE = HexColor("#ea580c")
TEAL = HexColor("#0f766e")
SKY = HexColor("#0284c7")
PAPER = HexColor("#f8fafc")
LINE = HexColor("#e2e8f0")

C_NAVY = (15, 23, 42)
C_SLATE = (51, 65, 85)
C_MUTED = (100, 116, 139)
C_ORANGE = (234, 88, 12)
C_TEAL = (15, 118, 110)
C_SKY = (2, 132, 199)
C_WHITE = (255, 255, 255)
C_BG = (241, 245, 249)
C_SOFT = (255, 247, 237)
C_SOFT_TEAL = (204, 251, 241)
C_SOFT_SKY = (224, 242, 254)


def font(name: str, size: int):
    file = {"r": "segoeui.ttf", "b": "segoeuib.ttf", "c": "consola.ttf"}[name]
    return ImageFont.truetype(str(FONTS / file), size)


def rounded(draw, box, radius, fill):
    draw.rounded_rectangle(box, radius=radius, fill=fill)


def text(draw, xy, value, fnt, fill):
    draw.text(xy, value, font=fnt, fill=fill)


def center_text(draw, cx, y, value, fnt, fill):
    bbox = draw.textbbox((0, 0), value, font=fnt)
    w = bbox[2] - bbox[0]
    draw.text((cx - w / 2, y), value, font=fnt, fill=fill)


def fig_mapa_unidad():
    img = Image.new("RGB", (1400, 620), C_BG)
    draw = ImageDraw.Draw(img)
    text(draw, (48, 28), "Unidad 12 · Del demo al cierre", font("b", 34), C_NAVY)
    text(
        draw,
        (48, 78),
        "Primero se muestra el valor (Demo Day). Después se cierra el ciclo: retrospección y lecciones.",
        font("r", 22),
        C_MUTED,
    )
    blocks = [
        ("12.1 Demo Day", "Exposición ejecutiva\ny demostración viva", C_TEAL, C_SOFT_TEAL),
        ("Feedback", "Preguntas, observaciones\ny validación del valor", C_SKY, C_SOFT_SKY),
        ("12.2 Cierre", "Retrospectiva de equipo\ny lecciones aprendidas", C_ORANGE, C_SOFT),
        ("Resultado", "Proyecto cerrado con\nevidencia y mejora", C_NAVY, (226, 232, 240)),
    ]
    x = 60
    for i, (t, b, accent, soft) in enumerate(blocks):
        rounded(draw, (x, 160, x + 280, 480), 24, C_WHITE)
        rounded(draw, (x + 24, 190, x + 256, 270), 14, soft)
        center_text(draw, x + 140, 215, t, font("b", 26), accent)
        for j, line in enumerate(b.split("\n")):
            center_text(draw, x + 140, 320 + j * 40, line, font("r", 22), C_SLATE)
        if i < len(blocks) - 1:
            draw.line((x + 290, 320, x + 330, 320), fill=C_ORANGE, width=6)
            draw.polygon([(x + 330, 320), (x + 312, 308), (x + 312, 332)], fill=C_ORANGE)
        x += 340
    return img


def fig_demo_day():
    img = Image.new("RGB", (1400, 720), C_BG)
    draw = ImageDraw.Draw(img)
    text(draw, (48, 28), "Anatomía de un Demo Day efectivo", font("b", 34), C_NAVY)
    parts = [
        ("Antes", ["Ensayar 2–3 veces", "Ambiente listo", "Datos de prueba", "Roles claros", "Respaldo offline"]),
        ("Durante", ["Historia + demo", "Flujo real", "Pantallas clave", "Límites honestos", "Preguntas abiertas"]),
        ("Después", ["Anotar feedback", "Comprometer mejoras", "Entregar evidencias", "Agradecer", "Cerrar formalmente"]),
    ]
    colors = [C_TEAL, C_SKY, C_ORANGE]
    softs = [C_SOFT_TEAL, C_SOFT_SKY, C_SOFT]
    x = 70
    for i, (title, items) in enumerate(parts):
        rounded(draw, (x, 120, x + 400, 660), 24, C_WHITE)
        draw.rectangle((x, 120, x + 14, 660), fill=colors[i])
        rounded(draw, (x + 36, 150, x + 364, 220), 14, softs[i])
        center_text(draw, x + 200, 172, title, font("b", 30), colors[i])
        for j, line in enumerate(items):
            text(draw, (x + 50, 270 + j * 70), "●  " + line, font("r", 24), C_SLATE)
        x += 440
    return img


def fig_pitch():
    img = Image.new("RGB", (1400, 640), C_BG)
    draw = ImageDraw.Draw(img)
    text(draw, (48, 28), "Estructura de la exposición ejecutiva (8–12 min)", font("b", 34), C_NAVY)
    steps = [
        ("1", "Problema", "¿A quién duele\ny por qué importa?"),
        ("2", "Solución", "Qué construyeron\ny para quién"),
        ("3", "Demo", "Flujo vivo\nen la aplicación"),
        ("4", "Técnica", "Stack, BD, roles\ny decisión clave"),
        ("5", "Cierre", "Logros, límites\ny siguiente paso"),
    ]
    x = 50
    for i, (n, t, b) in enumerate(steps):
        rounded(draw, (x, 140, x + 240, 520), 22, C_WHITE)
        rounded(draw, (x + 80, 170, x + 160, 250), 40, C_SOFT if i % 2 else C_SOFT_TEAL)
        center_text(draw, x + 120, 195, n, font("b", 36), C_ORANGE if i % 2 else C_TEAL)
        center_text(draw, x + 120, 290, t, font("b", 28), C_NAVY)
        for j, line in enumerate(b.split("\n")):
            center_text(draw, x + 120, 360 + j * 36, line, font("r", 20), C_SLATE)
        if i < len(steps) - 1:
            draw.line((x + 250, 330, x + 270, 330), fill=C_ORANGE, width=5)
        x += 270
    rounded(draw, (50, 560, 1350, 610), 14, C_WHITE)
    text(
        draw,
        (80, 575),
        "Regla de oro: demostrar valor, no leer diapositivas. Una historia + un flujo real > diez pantallas sueltas.",
        font("r", 22),
        C_SLATE,
    )
    return img


def fig_retrospectiva():
    img = Image.new("RGB", (1400, 680), C_BG)
    draw = ImageDraw.Draw(img)
    text(draw, (48, 28), "Retrospectiva de equipo: cuatro cuadrantes", font("b", 34), C_NAVY)
    text(
        draw,
        (48, 78),
        "El objetivo no es culpar: es aprender y acordar 1–3 mejoras concretas para el siguiente ciclo.",
        font("r", 22),
        C_MUTED,
    )
    quads = [
        ((70, 150, 680, 390), "Qué salió bien", "Prácticas que conviene\nrepetir y proteger", C_TEAL, C_SOFT_TEAL),
        ((720, 150, 1330, 390), "Qué salió mal", "Fricciones, retrasos,\ndeudas y malentendidos", C_ORANGE, C_SOFT),
        ((70, 420, 680, 640), "Qué aprendimos", "Lecciones técnicas,\nde proceso y de cliente", C_SKY, C_SOFT_SKY),
        ((720, 420, 1330, 640), "Qué haremos distinto", "Acciones con dueño,\nfecha y criterio de éxito", C_NAVY, (226, 232, 240)),
    ]
    for box, title, body, accent, soft in quads:
        rounded(draw, box, 22, C_WHITE)
        x1, y1, x2, y2 = box
        draw.rectangle((x1, y1, x1 + 12, y2), fill=accent)
        rounded(draw, (x1 + 30, y1 + 28, x2 - 30, y1 + 90), 12, soft)
        text(draw, (x1 + 50, y1 + 45), title, font("b", 28), accent)
        for j, line in enumerate(body.split("\n")):
            text(draw, (x1 + 50, y1 + 130 + j * 40), line, font("r", 24), C_SLATE)
    return img


def fig_cierre():
    img = Image.new("RGB", (1400, 620), C_BG)
    draw = ImageDraw.Draw(img)
    text(draw, (48, 28), "Checklist de cierre ágil del proyecto", font("b", 34), C_NAVY)
    items = [
        ("Producto", "Demo estable, alcance acordado, pendientes visibles"),
        ("Código", "Repo ordenado, README, rama principal usable"),
        ("Documentación", "Manual de usuario y/o técnico según entrega"),
        ("Datos", "Respaldo, credenciales de ejemplo, no secretos reales"),
        ("Equipo", "Retrospectiva hecha, roles reconocidos, lecciones"),
        ("Formal", "Acta/evidencia, calificación, agradecimiento al cliente"),
    ]
    y = 110
    for i, (t, b) in enumerate(items):
        rounded(draw, (60, y, 1340, y + 70), 16, C_WHITE)
        rounded(draw, (80, y + 16, 280, y + 54), 12, C_SOFT_TEAL if i % 2 == 0 else C_SOFT)
        center_text(draw, 180, y + 24, t, font("b", 22), C_TEAL if i % 2 == 0 else C_ORANGE)
        text(draw, (310, y + 22), b, font("r", 24), C_SLATE)
        y += 82
    return img


def save_figs():
    FIG.mkdir(parents=True, exist_ok=True)
    mapping = {
        "mapa-unidad.png": fig_mapa_unidad,
        "demo-day.png": fig_demo_day,
        "pitch.png": fig_pitch,
        "retrospectiva.png": fig_retrospectiva,
        "cierre.png": fig_cierre,
    }
    paths = {}
    for name, fn in mapping.items():
        path = FIG / name
        fn().save(path, "PNG", optimize=True)
        paths[name] = path
    return paths


def styles():
    return {
        "cover_title": ParagraphStyle(
            "cover_title",
            fontName="Helvetica-Bold",
            fontSize=26,
            leading=30,
            textColor=HexColor("#ffffff"),
            spaceAfter=0,
        ),
        "cover_sub": ParagraphStyle(
            "cover_sub",
            fontName="Helvetica",
            fontSize=11,
            leading=15,
            textColor=HexColor("#cbd5e1"),
            spaceAfter=0,
        ),
        "h1": ParagraphStyle(
            "h1",
            fontName="Helvetica-Bold",
            fontSize=15,
            leading=19,
            textColor=NAVY,
            spaceBefore=12,
            spaceAfter=6,
        ),
        "h2": ParagraphStyle(
            "h2",
            fontName="Helvetica-Bold",
            fontSize=12,
            leading=15,
            textColor=TEAL,
            spaceBefore=9,
            spaceAfter=4,
        ),
        "h3": ParagraphStyle(
            "h3",
            fontName="Helvetica-Bold",
            fontSize=10.5,
            leading=13,
            textColor=ORANGE,
            spaceBefore=7,
            spaceAfter=3,
        ),
        "body": ParagraphStyle(
            "body",
            fontName="Helvetica",
            fontSize=10.2,
            leading=14.5,
            textColor=SLATE,
            alignment=TA_JUSTIFY,
            spaceAfter=5,
        ),
        "bullet": ParagraphStyle(
            "bullet",
            fontName="Helvetica",
            fontSize=10.2,
            leading=14,
            textColor=SLATE,
            leftIndent=6,
        ),
        "note": ParagraphStyle(
            "note",
            fontName="Helvetica",
            fontSize=9.6,
            leading=13,
            textColor=NAVY,
            backColor=PAPER,
            borderPadding=6,
            spaceBefore=4,
            spaceAfter=8,
        ),
        "example": ParagraphStyle(
            "example",
            fontName="Helvetica",
            fontSize=9.6,
            leading=13,
            textColor=SLATE,
            spaceBefore=2,
            spaceAfter=6,
        ),
        "caption": ParagraphStyle(
            "caption",
            fontName="Helvetica",
            fontSize=8.5,
            leading=11,
            textColor=MUTED,
            alignment=1,
            spaceBefore=2,
            spaceAfter=10,
        ),
    }


def bullets(items, s):
    return ListFlowable(
        [ListItem(Paragraph(item, s["bullet"]), leftIndent=12, bulletColor=ORANGE) for item in items],
        bulletType="bullet",
        start="•",
        leftIndent=10,
        spaceBefore=2,
        spaceAfter=6,
    )


def fig(path: Path, caption: str, s, ratio=0.48):
    with Image.open(path) as im:
        w, h = im.size
    max_w = 180 * mm * min(1.0, ratio / 0.48 if ratio else 1.0)
    max_w = min(180 * mm, max_w)
    draw_w = max_w
    draw_h = draw_w * (h / w)
    if draw_h > 95 * mm:
        scale = (95 * mm) / draw_h
        draw_w *= scale
        draw_h *= scale
    img = RLImage(str(path), width=draw_w, height=draw_h)
    return [img, Paragraph(caption, s["caption"])]


def build_pdf(paths):
    s = styles()
    doc = SimpleDocTemplate(
        str(PDF),
        pagesize=A4,
        leftMargin=15 * mm,
        rightMargin=15 * mm,
        topMargin=13 * mm,
        bottomMargin=13 * mm,
        title="Unidad 12 — Cierre ágil de proyecto y presentación de resultados",
        author="CECyTEM · SimEvaluación",
    )
    story = []

    cover = Table(
        [
            [Paragraph("CECyTEM Plantel Huixquilucan", s["cover_sub"])],
            [Spacer(1, 6)],
            [Paragraph("Desarrollo de software · Gestión ágil de proyectos", s["cover_sub"])],
            [Spacer(1, 16)],
            [Paragraph("Unidad 12<br/>Cierre ágil y presentación<br/>de resultados", s["cover_title"])],
            [Spacer(1, 14)],
            [Paragraph("Demo Day · Exposición ejecutiva · Retrospectiva · Lecciones aprendidas", s["cover_sub"])],
        ],
        colWidths=[172 * mm],
    )
    cover.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), NAVY),
                ("TOPPADDING", (0, 0), (-1, -1), 9),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
                ("LEFTPADDING", (0, 0), (-1, -1), 14),
                ("RIGHTPADDING", (0, 0), (-1, -1), 14),
                ("BOX", (0, 0), (-1, -1), 0, NAVY),
            ]
        )
    )
    story.append(cover)
    story.append(Spacer(1, 12))
    story.append(
        Paragraph(
            "Este material desarrolla con amplitud la <b>Unidad 12</b>: cómo celebrar y ejecutar un "
            "<b>Demo Day</b> con exposición ejecutiva de proyectos de software, y cómo cerrar un "
            "<b>proyecto ágil</b> con evaluación final, retrospección de equipo y lecciones aprendidas. "
            "Sirve para proyectos escolares (Scrum, equipos de 4–6) y para entregas reales ante docente, "
            "cliente o jurado.",
            s["body"],
        )
    )

    story.append(Paragraph("1. Propósito de la unidad", s["h1"]))
    story.append(
        Paragraph(
            "En metodologías ágiles el final de un ciclo no es “apagar la computadora”. Es un momento de "
            "transparencia: se muestra lo construido, se recibe retroalimentación y el equipo reflexiona "
            "para mejorar. Sin demo, el valor queda oculto. Sin retrospectiva, se repiten los mismos errores.",
            s["body"],
        )
    )
    story.append(
        bullets(
            [
                "<b>12.1</b> Celebrar el Demo Day y exponer el proyecto de forma ejecutiva (claro, breve, demostrable).",
                "<b>12.2</b> Cerrar el proyecto ágil: evaluar el trabajo, hacer retrospección y documentar lecciones.",
                "Conectar producto (software) con proceso (equipo) y con aprendizaje (formación técnica).",
            ],
            s,
        )
    )
    story.extend(fig(paths["mapa-unidad.png"], "Figura 1. Del Demo Day al cierre formal del proyecto.", s))

    story.append(CondPageBreak(40 * mm))
    story.append(Paragraph("2. Tema 12.1 — Celebración del Demo Day", s["h1"]))
    story.append(
        Paragraph(
            "El <b>Demo Day</b> (o Sprint Review / día de demostración) es el evento en el que el equipo "
            "muestra el incremento de producto a interesados: docente, compañeros, posibles usuarios o "
            "clientes. No es un examen oral improvisado: es una <b>celebración del trabajo hecho</b> y una "
            "oportunidad de validar si lo construido resuelve el problema planteado.",
            s["body"],
        )
    )
    story.append(Paragraph("¿Por qué “celebrar”?", s["h2"]))
    story.append(
        Paragraph(
            "Celebrar no significa fiesta vacía. Significa reconocer el esfuerzo, el trabajo en equipo y el "
            "avance tangible. En entornos escolares, muchos equipos solo “entregan el .exe” o el enlace; el "
            "Demo Day obliga a <b>hablar del valor</b>, a demostrar flujos y a sostener preguntas. Eso forma "
            "habilidades profesionales: comunicación, presencia, honestidad técnica y manejo de presión.",
            s["body"],
        )
    )
    story.append(Paragraph("Objetivos del Demo Day", s["h2"]))
    story.append(
        bullets(
            [
                "Mostrar un <b>incremento usable</b> (aunque no esté perfecto).",
                "Validar con la audiencia si el flujo principal tiene sentido.",
                "Recibir feedback accionable (qué falta, qué confunde, qué conviene priorizar).",
                "Visibilizar roles: líder, desarrollo, pruebas, documentación, diseño.",
                "Cerrar el ciclo con evidencia: capturas, video corto, checklist o bitácora de demo.",
            ],
            s,
        )
    )
    story.append(Paragraph("Qué NO es un Demo Day", s["h2"]))
    story.append(
        bullets(
            [
                "No es leer 20 diapositivas sin abrir el sistema.",
                "No es improvisar un login fallido porque nadie probó el ambiente.",
                "No es culpar a un integrante frente al público.",
                "No es ocultar limitaciones: es mejor declararlas y mostrar el camino.",
                "No es “ganar” a otros equipos: es demostrar valor propio con claridad.",
            ],
            s,
        )
    )
    story.extend(fig(paths["demo-day.png"], "Figura 2. Antes, durante y después del Demo Day.", s))

    story.append(Paragraph("Preparación (antes del día)", s["h2"]))
    story.append(
        bullets(
            [
                "<b>Guion de demo:</b> problema → solución → 1 flujo feliz → 1 detalle técnico → cierre.",
                "<b>Ambiente:</b> BD con datos de prueba, usuarios Director/Docente, CSV listos, proyector probado.",
                "<b>Plan B:</b> video o capturas numeradas si falla la red o MySQL.",
                "<b>Ensayo:</b> cronometrar 8–12 minutos; cada integrante sabe qué dice y cuándo.",
                "<b>Roles en escena:</b> narrador, operador del sistema, apoyo técnico, tomador de notas.",
            ],
            s,
        )
    )
    story.append(
        Paragraph(
            "<b>Ejemplo escolar (SAT / alerta temprana):</b> “Hoy demostramos el pase de lista del docente, "
            "la alerta al llegar al umbral de faltas y la carta compromiso en Dirección. Empezamos con el "
            "login de docente del grupo 3°A…”",
            s["example"],
        )
    )

    story.append(CondPageBreak(35 * mm))
    story.append(Paragraph("3. Tema 12.1 — Exposición ejecutiva de proyectos de software", s["h1"]))
    story.append(
        Paragraph(
            "La <b>exposición ejecutiva</b> es la capa de comunicación que acompaña a la demo: sintetiza "
            "para una audiencia que no tiene todo el día. “Ejecutiva” no significa corporativa vacía: "
            "significa <b>prioridad, claridad y decisión</b>. El oyente debe entender en minutos qué "
            "problema resuelven, qué construyeron y por qué confiar en el resultado.",
            s["body"],
        )
    )
    story.append(Paragraph("Estructura recomendada (8–12 minutos)", s["h2"]))
    story.append(
        bullets(
            [
                "<b>1. Problema (1 min):</b> contexto real (escuela, proceso, proceso). Dolor concreto.",
                "<b>2. Solución (1–2 min):</b> nombre del sistema, usuarios (roles) y promesa de valor.",
                "<b>3. Demo viva (4–6 min):</b> un flujo de punta a punta; evitar menús sin propósito.",
                "<b>4. Decisión técnica (1–2 min):</b> stack, BD, seguridad básica, una decisión difícil.",
                "<b>5. Cierre (1 min):</b> logros, limitaciones conocidas, siguiente incremento o entrega.",
            ],
            s,
        )
    )
    story.extend(fig(paths["pitch.png"], "Figura 3. Guion de exposición ejecutiva en cinco bloques.", s))

    story.append(Paragraph("Lenguaje y postura", s["h2"]))
    story.append(
        bullets(
            [
                "Hablar al público, no a la pantalla; el operador puede mirar el teclado, el narrador no.",
                "Preferir verbos de valor: “el docente registra”, “Dirección identifica alertas”.",
                "Evitar jerga innecesaria; si usan “API” o “ORM”, explíquenlo en una frase.",
                "Si algo falla: respirar, activar plan B, no pelear con el proyector en silencio.",
                "Responder “no lo implementamos aún; está en el backlog” es más profesional que inventar.",
            ],
            s,
        )
    )
    story.append(Paragraph("Criterios de una buena exposición", s["h2"]))
    story.append(
        bullets(
            [
                "<b>Claridad:</b> cualquier compañero de otro equipo entiende el propósito.",
                "<b>Demostrabilidad:</b> el sistema se ve funcionando, no solo se describe.",
                "<b>Coherencia:</b> lo dicho coincide con pantallas, datos y roles.",
                "<b>Honestidad:</b> límites y riesgos quedan dichos sin dramatizar ni ocultar.",
                "<b>Equipo:</b> más de una voz; no monopoliza una sola persona.",
            ],
            s,
        )
    )
    story.append(
        Paragraph(
            "<b>Errores frecuentes:</b> empezar por el código; demasiadas diapositivas; demo sin datos; "
            "nadie sabe quién opera; responder a todo con “está en el README”; no dejar tiempo a preguntas.",
            s["note"],
        )
    )

    story.append(CondPageBreak(40 * mm))
    story.append(Paragraph("4. Tema 12.2 — Cierre del proyecto ágil", s["h1"]))
    story.append(
        Paragraph(
            "Cerrar un proyecto ágil es declarar que el incremento (o el proyecto escolar) alcanzó un "
            "estado acordado de <b>hecho</b> (Definition of Done), entregar evidencias y liberar al equipo "
            "con aprendizaje documentado. En Scrum formal, el cierre de sprint incluye Review + Retro; "
            "en un proyecto de semestre, el cierre agrega empaquetado, documentación y evaluación académica.",
            s["body"],
        )
    )
    story.append(Paragraph("¿Qué se cierra exactamente?", s["h2"]))
    story.append(
        bullets(
            [
                "<b>Alcance:</b> qué quedó dentro y qué quedó fuera (backlog residual).",
                "<b>Producto:</b> build, instalador, URL o repositorio usable por el evaluador.",
                "<b>Calidad mínima:</b> flujos críticos probados; defectos conocidos listados.",
                "<b>Conocimiento:</b> README, manuales, decisiones técnicas relevantes.",
                "<b>Relación de equipo:</b> roles, conflictos resueltos o pendientes transparentes.",
                "<b>Formalidad académica:</b> evidencias, checklist, calificación y feedback docente.",
            ],
            s,
        )
    )
    story.extend(fig(paths["cierre.png"], "Figura 4. Checklist práctico de cierre ágil.", s))

    story.append(Paragraph("Definition of Done (ejemplo escolar)", s["h2"]))
    story.append(
        bullets(
            [
                "El flujo principal funciona en una máquina limpia o en el laboratorio.",
                "Hay usuarios de prueba y datos suficientes para la demo.",
                "El repositorio está público (si aplica) y el README explica cómo arrancar.",
                "Existe evidencia de trabajo en equipo (reporte diario, commits, roles).",
                "Se hizo Demo Day y se registró al menos una lección aprendida por integrante.",
            ],
            s,
        )
    )
    story.append(
        Paragraph(
            "Sin Definition of Done, “terminar” significa cosas distintas para cada persona: uno cree que "
            "basta el código; otro exige manual; otro solo mira la calificación. El cierre ágil alinea esas "
            "expectativas <b>antes</b> de pelear al final.",
            s["body"],
        )
    )

    story.append(CondPageBreak(40 * mm))
    story.append(Paragraph("5. Tema 12.2 — Evaluación final y retrospección de equipo", s["h1"]))
    story.append(
        Paragraph(
            "La <b>evaluación final</b> puede ser docente (rúbrica, checklist, calificación 0–8 del "
            "proyecto) y también interna: el equipo se mira a sí mismo. La <b>retrospectiva</b> "
            "(retrospección) es la ceremonia ágil para inspeccionar personas, relaciones, procesos y "
            "herramientas, y acordar mejoras. No sustituye la calificación: la enriquece con aprendizaje.",
            s["body"],
        )
    )
    story.append(Paragraph("Principios de una retrospectiva sana", s["h2"]))
    story.append(
        bullets(
            [
                "<b>Seguridad psicológica:</b> se critica el proceso, no a la persona.",
                "<b>Evidencia:</b> se habla de hechos (“faltó el reporte 3 días”), no de etiquetas.",
                "<b>Participación:</b> todos hablan; el líder facilita, no dicta la verdad.",
                "<b>Pocas acciones:</b> 1 a 3 mejoras con dueño y fecha; no una lista interminable.",
                "<b>Cierre con compromiso:</b> se escribe qué se hará distinto la próxima vez.",
            ],
            s,
        )
    )
    story.extend(fig(paths["retrospectiva.png"], "Figura 5. Cuatro cuadrantes de la retrospectiva.", s))

    story.append(Paragraph("Guion sugerido (30–45 minutos)", s["h2"]))
    story.append(
        bullets(
            [
                "<b>Apertura (3 min):</b> objetivo y reglas (“sin ataques personales”).",
                "<b>Recolección (10–15 min):</b> cada quien anota bien / mal / ideas (papeles o documento).",
                "<b>Agrupación (5 min):</b> temas repetidos (comunicación, Git, alcance, pruebas).",
                "<b>Priorización (5 min):</b> votar los 2–3 temas más importantes.",
                "<b>Acciones (10 min):</b> para cada tema: qué haremos, quién, cuándo, cómo sabremos que sirvió.",
                "<b>Cierre (3 min):</b> agradecimiento y lectura en voz alta de los compromisos.",
            ],
            s,
        )
    )
    story.append(Paragraph("Preguntas guía", s["h2"]))
    story.append(
        bullets(
            [
                "¿En qué momento el equipo avanzó más rápido y por qué?",
                "¿Qué decisión técnica nos costó más caro (tiempo/retrabajo)?",
                "¿Cómo fue la comunicación del líder con el resto?",
                "¿El REPORTE / bitácora reflejó el trabajo real?",
                "¿Qué haríamos en la primera semana si volviéramos a empezar?",
            ],
            s,
        )
    )
    story.append(
        Paragraph(
            "<b>Vinculo con evaluación:</b> si un integrante no aparece en el reporte varios días, la "
            "retrospectiva debe nombrarlo con datos. Eso alimenta una calificación individual justa del "
            "proyecto (no todos merecen el mismo 8 solo porque el producto final “se ve bien”).",
            s["note"],
        )
    )

    story.append(CondPageBreak(35 * mm))
    story.append(Paragraph("6. Tema 12.2 — Lecciones aprendidas", s["h1"]))
    story.append(
        Paragraph(
            "Las <b>lecciones aprendidas</b> son el conocimiento explícito que queda después del proyecto: "
            "qué repetir, qué evitar y qué enseñar al siguiente equipo. Sin escribirlas, el aprendizaje se "
            "evapora cuando cambia el semestre o el integrante se va.",
            s["body"],
        )
    )
    story.append(Paragraph("Cómo redactar una lección útil", s["h2"]))
    story.append(
        bullets(
            [
                "<b>Contexto:</b> qué estábamos haciendo.",
                "<b>Qué pasó:</b> hecho observable.",
                "<b>Impacto:</b> tiempo perdido, defectos, conflicto, logro.",
                "<b>Aprendizaje:</b> principio generalizable.",
                "<b>Recomendación:</b> acción concreta para el futuro.",
            ],
            s,
        )
    )
    story.append(
        Paragraph(
            "<b>Ejemplo débil:</b> “Hay que comunicarnos mejor.”<br/>"
            "<b>Ejemplo fuerte:</b> “Cuando no fijamos dueño del merge el viernes, el domingo chocaron dos "
            "CRUDs y perdimos 4 horas. Aprendimos a nombrar un responsable de integración cada sprint y a "
            "fusionar antes del mediodía del viernes.”",
            s["example"],
        )
    )
    story.append(Paragraph("Categorías típicas en proyectos de software escolar", s["h2"]))
    story.append(
        bullets(
            [
                "<b>Técnicas:</b> modelado de BD, validaciones, despliegue, Git, pruebas.",
                "<b>Producto:</b> priorizar flujo feliz antes de pantallas decorativas.",
                "<b>Equipo:</b> roles, carga desigual, liderazgo, horarios.",
                "<b>Cliente/usuario:</b> lenguaje de pantallas, usabilidad, capacitación.",
                "<b>Gestión:</b> alcance inflado, falta de Definition of Done, demos tardías.",
            ],
            s,
        )
    )

    story.append(Paragraph("7. Rubrica breve de la unidad (orientativa)", s["h1"]))
    story.append(
        bullets(
            [
                "<b>Demo Day (exposición + demo):</b> claridad, flujo demostrable, manejo de preguntas.",
                "<b>Cierre:</b> entregables, evidencias, ambiente reproducible.",
                "<b>Retrospectiva:</b> participación, acciones concretas, tono profesional.",
                "<b>Lecciones:</b> al menos una lección bien redactada por integrante o por equipo.",
                "<b>Individual:</b> aporte sostenido (reporte, commits, roles) — no solo presencia el día del demo.",
            ],
            s,
        )
    )

    story.append(Paragraph("8. Actividad sugerida de clase", s["h1"]))
    story.append(
        bullets(
            [
                "Ensayar la exposición ejecutiva en 10 minutos con cronómetro.",
                "Hacer la demo con un compañero de otro equipo como “usuario”.",
                "Correr una retrospectiva de 25 minutos con los cuatro cuadrantes.",
                "Redactar 3 lecciones aprendidas del equipo (formato contexto → hecho → impacto → recomendación).",
                "Completar el checklist de cierre y marcar pendientes abiertos con dueño.",
            ],
            s,
        )
    )

    story.append(Paragraph("9. Cierre", s["h1"]))
    story.append(
        Paragraph(
            "Un proyecto ágil no termina cuando el código “ya corre”. Termina cuando el valor se "
            "<b>demostró</b> (Demo Day y exposición ejecutiva), el trabajo se <b>cerró</b> con evidencia "
            "y el equipo <b>aprendió</b> con una retrospección honesta. Celebrar el demo y documentar "
            "lecciones no es adorno: es la diferencia entre entregar software y crecer como ingenieros "
            "y como equipo.",
            s["body"],
        )
    )
    story.append(Spacer(1, 8))
    story.append(
        Paragraph(
            "CECyTEM Plantel Huixquilucan · Unidad 12 · Cierre ágil de proyecto y presentación de resultados",
            s["caption"],
        )
    )

    doc.build(story)
    return PDF


def main():
    paths = save_figs()
    out = build_pdf(paths)
    print(f"PDF generado: {out}")


if __name__ == "__main__":
    main()
