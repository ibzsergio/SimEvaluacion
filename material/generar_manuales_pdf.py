"""Genera el PDF de clase: Manual técnico y manual de usuario (concepto y estructura)."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.colors import HexColor, white
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    CondPageBreak,
    KeepTogether,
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
FIG = ROOT / "figuras-manuales"
PDF = ROOT / "Manual-Tecnico-y-Manual-de-Usuario.pdf"
FONTS = Path(r"C:\Windows\Fonts")

NAVY = HexColor("#0f172a")
SLATE = HexColor("#334155")
MUTED = HexColor("#64748b")
ORANGE = HexColor("#ea580c")
TEAL = HexColor("#0f766e")
SKY = HexColor("#0284c7")
PAPER = HexColor("#f8fafc")
LINE = HexColor("#e2e8f0")
CODE_BG = HexColor("#0f172a")
CODE_FG = HexColor("#e2e8f0")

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


def fig_dos_manuales():
    img = Image.new("RGB", (1400, 620), C_BG)
    draw = ImageDraw.Draw(img)
    text(draw, (48, 28), "Dos documentos, dos públicos, un mismo sistema", font("b", 34), C_NAVY)
    text(
        draw,
        (48, 78),
        "El manual de usuario explica cómo usar. El manual técnico explica cómo está hecho y cómo mantenerlo.",
        font("r", 22),
        C_MUTED,
    )

    # User manual card
    rounded(draw, (60, 150, 660, 560), 28, C_WHITE)
    draw.rectangle((60, 150, 74, 560), fill=C_TEAL)
    rounded(draw, (100, 180, 620, 260), 18, C_SOFT_TEAL)
    center_text(draw, 360, 205, "Manual de usuario", font("b", 32), C_TEAL)
    items_u = [
        "Público: usuario final / operador",
        "Lenguaje: claro, sin jerga dura",
        "Enfoque: tareas y pantallas",
        "Meta: que sepa usar el sistema",
        "Incluye: instalación básica, menús,",
        "          pasos, errores frecuentes",
    ]
    for i, line in enumerate(items_u):
        text(draw, (110, 300 + i * 38), "•  " + line, font("r", 22), C_SLATE)

    # Tech manual card
    rounded(draw, (740, 150, 1340, 560), 28, C_WHITE)
    draw.rectangle((740, 150, 754, 560), fill=C_ORANGE)
    rounded(draw, (780, 180, 1300, 260), 18, C_SOFT)
    center_text(draw, 1040, 205, "Manual técnico", font("b", 32), C_ORANGE)
    items_t = [
        "Público: desarrollador / soporte",
        "Lenguaje: técnico y preciso",
        "Enfoque: arquitectura y detalle",
        "Meta: mantener, corregir, ampliar",
        "Incluye: requisitos, BD, módulos,",
        "          APIs, despliegue, versiones",
    ]
    for i, line in enumerate(items_t):
        text(draw, (790, 300 + i * 38), "•  " + line, font("r", 22), C_SLATE)
    return img


def fig_audiencias():
    img = Image.new("RGB", (1400, 560), C_BG)
    draw = ImageDraw.Draw(img)
    text(draw, (48, 28), "¿Para quién se escribe cada manual?", font("b", 34), C_NAVY)

    rows = [
        (120, "Usuario final", "Alumno, docente, administrativo,\ncliente. Quiere completar una tarea\nsin saber programación.", C_TEAL, C_SOFT_TEAL),
        (520, "Soporte / mesa de ayuda", "Resuelve incidencias. Necesita\ndiagnóstico, logs y pasos de\nrecuperación (más técnico).", C_SKY, C_SOFT_SKY),
        (920, "Desarrollador / equipo", "Entiende código, BD y despliegue.\nActualiza el sistema y documenta\ncambios de versión.", C_ORANGE, C_SOFT),
    ]
    for x, title, body, accent, soft in rows:
        rounded(draw, (x, 120, x + 360, 480), 24, C_WHITE)
        rounded(draw, (x + 24, 150, x + 336, 230), 16, soft)
        center_text(draw, x + 180, 175, title, font("b", 24), accent)
        for j, line in enumerate(body.split("\n")):
            center_text(draw, x + 180, 270 + j * 40, line, font("r", 20), C_SLATE)
    return img


def fig_estructura_usuario():
    img = Image.new("RGB", (1400, 720), C_BG)
    draw = ImageDraw.Draw(img)
    text(draw, (48, 28), "Estructura básica del manual de usuario", font("b", 34), C_NAVY)
    text(draw, (48, 78), "Orden sugerido para sistemas escolares / apps de escritorio o web.", font("r", 22), C_MUTED)

    blocks = [
        ("1. Portada e identificación", "Nombre del sistema, versión, institución, fecha."),
        ("2. Introducción y objetivo", "Para qué sirve el sistema y a quién va dirigido."),
        ("3. Requisitos e instalación", "Equipo mínimo, cómo instalar o acceder."),
        ("4. Primeros pasos / acceso", "Inicio de sesión, roles, pantalla principal."),
        ("5. Funciones por módulo", "Paso a paso con capturas: altas, consultas, reportes."),
        ("6. Mensajes y errores comunes", "Qué significa cada aviso y cómo resolverlo."),
        ("7. Preguntas frecuentes (FAQ)", "Dudas repetidas del usuario real."),
        ("8. Glosario y contacto", "Términos simples + a quién pedir ayuda."),
    ]
    y = 130
    for i, (title, desc) in enumerate(blocks):
        x1 = 60 if i % 2 == 0 else 720
        if i % 2 == 0 and i > 0:
            y += 130
        rounded(draw, (x1, y, x1 + 620, y + 110), 18, C_WHITE)
        draw.rectangle((x1, y, x1 + 12, y + 110), fill=C_TEAL if i < 4 else C_SKY)
        text(draw, (x1 + 36, y + 22), title, font("b", 24), C_NAVY)
        text(draw, (x1 + 36, y + 62), desc, font("r", 20), C_MUTED)
    return img


def fig_estructura_tecnico():
    img = Image.new("RGB", (1400, 720), C_BG)
    draw = ImageDraw.Draw(img)
    text(draw, (48, 28), "Estructura básica del manual técnico", font("b", 34), C_NAVY)
    text(draw, (48, 78), "Documento para quien construye, mantiene o despliega el sistema.", font("r", 22), C_MUTED)

    blocks = [
        ("1. Portada y control de versiones", "Historial de cambios, autores, revisión."),
        ("2. Alcance y arquitectura", "Diagrama general, capas, módulos."),
        ("3. Requisitos técnicos", "SO, runtime, BD, puertos, dependencias."),
        ("4. Modelo de datos", "Tablas, relaciones, diccionario de datos."),
        ("5. Instalación y configuración", "Entorno, variables, build, .exe / servidor."),
        ("6. Interfaces e integraciones", "APIs, archivos, servicios externos."),
        ("7. Seguridad y respaldos", "Roles, contraseñas, backup y restore."),
        ("8. Mantenimiento y troubleshooting", "Logs, fallas conocidas, procedimientos."),
    ]
    y = 130
    for i, (title, desc) in enumerate(blocks):
        x1 = 60 if i % 2 == 0 else 720
        if i % 2 == 0 and i > 0:
            y += 130
        rounded(draw, (x1, y, x1 + 620, y + 110), 18, C_WHITE)
        draw.rectangle((x1, y, x1 + 12, y + 110), fill=C_ORANGE if i < 4 else C_SKY)
        text(draw, (x1 + 36, y + 22), title, font("b", 24), C_NAVY)
        text(draw, (x1 + 36, y + 62), desc, font("r", 20), C_MUTED)
    return img


def fig_comparativa():
    img = Image.new("RGB", (1400, 680), C_BG)
    draw = ImageDraw.Draw(img)
    text(draw, (48, 28), "Comparativa rápida", font("b", 34), C_NAVY)

    headers = ["Aspecto", "Manual de usuario", "Manual técnico"]
    rows = [
        ["Pregunta clave", "¿Cómo lo uso?", "¿Cómo está hecho?"],
        ["Nivel de detalle", "Operativo / pantallas", "Arquitectura / código / BD"],
        ["Ejemplos", "Capturas y pasos", "Diagramas, SQL, configs"],
        ["Actualización", "Cuando cambia la UI", "Cuando cambia el sistema"],
        ["Éxito", "El usuario trabaja solo", "El equipo mantiene el sistema"],
    ]
    col_w = [280, 480, 480]
    x0, y0 = 60, 120
    # header
    x = x0
    for i, h in enumerate(headers):
        rounded(draw, (x, y0, x + col_w[i] - 16, y0 + 70), 14, C_NAVY)
        center_text(draw, x + (col_w[i] - 16) / 2, y0 + 22, h, font("b", 22), C_WHITE)
        x += col_w[i]
    y = y0 + 90
    for r, row in enumerate(rows):
        x = x0
        bg = C_WHITE if r % 2 == 0 else C_BG
        for i, cell in enumerate(row):
            rounded(draw, (x, y, x + col_w[i] - 16, y + 80), 12, bg)
            color = C_ORANGE if i == 0 else C_SLATE
            fnt = font("b", 20) if i == 0 else font("r", 20)
            center_text(draw, x + (col_w[i] - 16) / 2, y + 28, cell, fnt, color)
            x += col_w[i]
        y += 95
    return img


def fig_ventajas():
    img = Image.new("RGB", (1400, 720), C_BG)
    draw = ImageDraw.Draw(img)
    text(draw, (48, 28), "Ventajas y límites de cada manual", font("b", 34), C_NAVY)

    # User advantages
    rounded(draw, (48, 100, 680, 400), 24, C_WHITE)
    draw.rectangle((48, 100, 62, 400), fill=C_TEAL)
    text(draw, (90, 120), "Manual de usuario — ventajas", font("b", 26), C_TEAL)
    for i, line in enumerate(
        [
            "Autonomía del operador",
            "Menos dependencia del programador",
            "Capacitación más rápida",
            "Uso estandarizado del sistema",
            "Evidencia clara de entrega escolar",
        ]
    ):
        text(draw, (90, 175 + i * 38), "▲  " + line, font("r", 22), C_SLATE)

    # Tech advantages
    rounded(draw, (720, 100, 1352, 400), 24, C_WHITE)
    draw.rectangle((720, 100, 734, 400), fill=C_ORANGE)
    text(draw, (762, 120), "Manual técnico — ventajas", font("b", 26), C_ORANGE)
    for i, line in enumerate(
        [
            "Instalación reproducible",
            "Mantenimiento sin adivinar",
            "Onboarding de nuevos integrantes",
            "Menos riesgo al cambiar de versión",
            "Base para auditoría y soporte",
        ]
    ):
        text(draw, (762, 175 + i * 38), "▲  " + line, font("r", 22), C_SLATE)

    # Disadvantages strip
    rounded(draw, (48, 430, 1352, 680), 24, C_WHITE)
    text(draw, (90, 455), "Desventajas / costos si no se cuidan", font("b", 26), C_NAVY)
    text(
        draw,
        (90, 510),
        "Usuario: se desactualiza con cada cambio de pantalla · no sirve para depurar código · mal hecho confunde más",
        font("r", 20),
        C_SLATE,
    )
    text(
        draw,
        (90, 555),
        "Técnico: exige tiempo y disciplina · puede volverse obsoleto si no hay control de versiones · exceso de detalle lo hace ilegible",
        font("r", 20),
        C_SLATE,
    )
    text(
        draw,
        (90, 610),
        "Ambos: documentar mal es peor que no documentar · requieren revisión con usuarios reales o con el equipo",
        font("r", 20),
        C_MUTED,
    )
    return img


def fig_conformacion():
    img = Image.new("RGB", (1400, 640), C_BG)
    draw = ImageDraw.Draw(img)
    text(draw, (48, 28), "Conformación correcta de un manual", font("b", 34), C_NAVY)
    text(
        draw,
        (48, 78),
        "Partes que deben estar presentes para que el documento se considere bien formado.",
        font("r", 22),
        C_MUTED,
    )
    parts = [
        ("Identificación", "Portada, versión,\nfecha, autores"),
        ("Cuerpo", "Secciones\nordenadas y claras"),
        ("Apoyos", "Figuras, tablas,\nejemplos, capturas"),
        ("Cierre", "Glosario, anexos,\ncontacto / historial"),
        ("Calidad", "Revisión, prueba\ncon el lector real"),
    ]
    x = 70
    for i, (t, b) in enumerate(parts):
        rounded(draw, (x, 160, x + 240, 420), 22, C_WHITE)
        accent = [C_TEAL, C_SKY, C_ORANGE, C_TEAL, C_ORANGE][i]
        rounded(draw, (x + 20, 185, x + 220, 255), 14, C_SOFT_TEAL if i % 2 == 0 else C_SOFT)
        center_text(draw, x + 120, 205, t, font("b", 24), accent)
        for j, line in enumerate(b.split("\n")):
            center_text(draw, x + 120, 300 + j * 36, line, font("r", 20), C_SLATE)
        if i < len(parts) - 1:
            draw.line((x + 250, 290, x + 270, 290), fill=C_ORANGE, width=5)
        x += 260
    rounded(draw, (70, 470, 1330, 590), 18, C_WHITE)
    text(
        draw,
        (100, 510),
        "Sin identificación + cuerpo + apoyos + cierre + revisión, el “manual” queda incompleto o improvisado.",
        font("r", 22),
        C_SLATE,
    )
    return img


def fig_ciclo():
    img = Image.new("RGB", (1400, 520), C_BG)
    draw = ImageDraw.Draw(img)
    text(draw, (48, 28), "Los manuales viven con el sistema", font("b", 34), C_NAVY)
    text(
        draw,
        (48, 78),
        "No se escriben una sola vez: se actualizan en cada entrega importante.",
        font("r", 22),
        C_MUTED,
    )
    steps = [
        ("Analizar", "Quién usa\ny qué necesita"),
        ("Redactar", "Estructura +\nejemplos reales"),
        ("Revisar", "Prueba con\nusuario / equipo"),
        ("Publicar", "PDF o ayuda\nen la app"),
        ("Actualizar", "Nueva versión\n= nuevo apartado"),
    ]
    x = 70
    for i, (t, b) in enumerate(steps):
        rounded(draw, (x, 180, x + 220, 400), 22, C_WHITE)
        rounded(draw, (x + 20, 205, x + 200, 275), 14, C_SOFT if i % 2 == 0 else C_SOFT_TEAL)
        center_text(draw, x + 110, 225, t, font("b", 26), C_ORANGE if i % 2 == 0 else C_TEAL)
        for j, line in enumerate(b.split("\n")):
            center_text(draw, x + 110, 310 + j * 34, line, font("r", 20), C_SLATE)
        if i < len(steps) - 1:
            draw.line((x + 230, 290, x + 250, 290), fill=C_ORANGE, width=6)
            draw.polygon([(x + 250, 290), (x + 235, 280), (x + 235, 300)], fill=C_ORANGE)
        x += 260
    return img


def save_figs():
    FIG.mkdir(parents=True, exist_ok=True)
    mapping = {
        "dos-manuales.png": fig_dos_manuales,
        "audiencias.png": fig_audiencias,
        "estructura-usuario.png": fig_estructura_usuario,
        "estructura-tecnico.png": fig_estructura_tecnico,
        "comparativa.png": fig_comparativa,
        "ventajas.png": fig_ventajas,
        "conformacion.png": fig_conformacion,
        "ciclo.png": fig_ciclo,
    }
    paths = {}
    for name, fn in mapping.items():
        path = FIG / name
        fn().save(path, "PNG")
        paths[name] = path
    return paths


def styles():
    return {
        "h1": ParagraphStyle("h1", fontName="Helvetica-Bold", fontSize=18, leading=22, textColor=NAVY, spaceBefore=4, spaceAfter=8),
        "h2": ParagraphStyle("h2", fontName="Helvetica-Bold", fontSize=13, leading=17, textColor=TEAL, spaceBefore=10, spaceAfter=5),
        "h3": ParagraphStyle("h3", fontName="Helvetica-Bold", fontSize=11.5, leading=15, textColor=ORANGE, spaceBefore=7, spaceAfter=3),
        "body": ParagraphStyle("body", fontName="Helvetica", fontSize=10.2, leading=14.5, textColor=SLATE, alignment=TA_JUSTIFY, spaceAfter=5),
        "bullet": ParagraphStyle("bullet", fontName="Helvetica", fontSize=10.2, leading=14, textColor=SLATE, leftIndent=6),
        "caption": ParagraphStyle("caption", fontName="Helvetica-Oblique", fontSize=9, leading=11, textColor=MUTED, alignment=TA_CENTER, spaceAfter=8),
        "cover_title": ParagraphStyle("cover_title", fontName="Helvetica-Bold", fontSize=24, leading=30, textColor=white, alignment=TA_CENTER),
        "cover_sub": ParagraphStyle("cover_sub", fontName="Helvetica", fontSize=11.5, leading=15, textColor=HexColor("#fdba74"), alignment=TA_CENTER),
        "note": ParagraphStyle(
            "note",
            fontName="Helvetica",
            fontSize=10,
            leading=13.5,
            textColor=NAVY,
            backColor=HexColor("#fff7ed"),
            borderPadding=7,
            spaceBefore=3,
            spaceAfter=7,
        ),
        "example": ParagraphStyle(
            "example",
            fontName="Helvetica",
            fontSize=10,
            leading=13.5,
            textColor=NAVY,
            backColor=HexColor("#ecfeff"),
            borderPadding=7,
            spaceBefore=3,
            spaceAfter=7,
        ),
        "code": ParagraphStyle(
            "code",
            fontName="Courier",
            fontSize=9,
            leading=12,
            textColor=CODE_FG,
            backColor=CODE_BG,
            leftIndent=6,
            rightIndent=6,
            spaceBefore=3,
            spaceAfter=7,
            borderPadding=7,
        ),
    }


def bullets(items, s):
    return ListFlowable(
        [ListItem(Paragraph(item, s["bullet"]), leftIndent=10, bulletColor=ORANGE) for item in items],
        bulletType="bullet",
        start="•",
        leftIndent=16,
        spaceBefore=1,
        spaceAfter=6,
    )


def fig(path: Path, caption: str, s, width=170 * mm, ratio=0.48):
    img = RLImage(str(path), width=width, height=width * ratio)
    img.hAlign = "CENTER"
    return KeepTogether([img, Paragraph(caption, s["caption"])])


def build_pdf(paths):
    s = styles()
    doc = SimpleDocTemplate(
        str(PDF),
        pagesize=A4,
        leftMargin=15 * mm,
        rightMargin=15 * mm,
        topMargin=13 * mm,
        bottomMargin=13 * mm,
        title="Manual técnico y manual de usuario — concepto y estructura",
        author="CECyTEM · SimEvaluación",
    )
    story = []

    cover = Table(
        [
            [Paragraph("CECyTEM Plantel Huixquilucan", s["cover_sub"])],
            [Spacer(1, 6)],
            [Paragraph("Desarrollo de software · Documentación del sistema", s["cover_sub"])],
            [Spacer(1, 16)],
            [Paragraph("Manual técnico<br/>y manual de usuario", s["cover_title"])],
            [Spacer(1, 14)],
            [Paragraph("Concepto, características, ventajas, desventajas, conformación y estructura", s["cover_sub"])],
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
            "Este material explica, con amplitud, qué es un <b>manual de usuario</b> y qué es un "
            "<b>manual técnico</b>: concepto, <b>características</b>, <b>ventajas</b>, <b>desventajas</b>, "
            "<b>conformación correcta</b>, estructura básica y buenas prácticas de redacción. Sirve para "
            "apps de escritorio, sistemas escolares, CRUDs, sistemas web, etc. La documentación no es un "
            "adorno: es parte de la calidad del producto.",
            s["body"],
        )
    )

    story.append(Paragraph("1. ¿Por qué documentar un sistema?", s["h1"]))
    story.append(
        Paragraph(
            "Cuando un equipo termina una aplicación, el conocimiento suele quedar en la cabeza de quien "
            "programó: qué tablas hay, cómo se inicia sesión, qué hacer si falla la base de datos, cómo "
            "generar el .exe o cómo dar de alta un usuario. Si esa persona no está, el sistema se vuelve "
            "frágil. Los manuales capturan ese conocimiento de forma ordenada.",
            s["body"],
        )
    )
    story.append(
        Paragraph(
            "En el entorno escolar y profesional se piden al menos dos documentos porque resuelven "
            "problemas distintos:",
            s["body"],
        )
    )
    story.append(
        bullets(
            [
                "<b>El usuario</b> necesita autonomía: entrar, capturar, consultar e imprimir sin llamar al programador.",
                "<b>El equipo técnico</b> necesita continuidad: instalar, corregir, respaldar y evolucionar el sistema.",
                "<b>La institución</b> necesita evidencia: que el proyecto está completo, transferible y mantenible.",
            ],
            s,
        )
    )
    story.append(
        Paragraph(
            "<b>Idea clave:</b> un sistema “terminado” sin manuales está incompleto. El software se usa "
            "y se mantiene; los manuales acompañan ambos momentos.",
            s["note"],
        )
    )

    story.append(Paragraph("2. Concepto general de manual", s["h1"]))
    story.append(
        Paragraph(
            "Un <b>manual</b> es un documento (impreso o digital) que instruye de manera sistemática. "
            "No es un ensayo libre ni un chat de dudas: tiene portada, objetivo, secciones numeradas, "
            "ejemplos y, cuando conviene, capturas o diagramas. Su valor está en que otra persona pueda "
            "seguirlo sin que el autor esté presente.",
            s["body"],
        )
    )
    story.append(Paragraph("Características de un buen manual", s["h2"]))
    story.append(
        bullets(
            [
                "<b>Claridad:</b> frases directas; una idea por párrafo o paso.",
                "<b>Orden:</b> de lo general a lo particular; de “cómo entro” a “cómo hago X”.",
                "<b>Precisión:</b> nombres reales de menús, botones, archivos y mensajes.",
                "<b>Ejemplos:</b> datos de muestra, pantallas y casos de uso reales del proyecto.",
                "<b>Actualización:</b> indica versión del sistema y fecha del documento.",
                "<b>Accesibilidad:</b> tipografía legible, índices y títulos que se puedan escanear rápido.",
            ],
            s,
        )
    )

    story.append(CondPageBreak(45 * mm))
    story.append(Paragraph("3. Manual de usuario: concepto", s["h1"]))
    story.append(
        Paragraph(
            "El <b>manual de usuario</b> (también llamado guía de usuario o manual de operación) describe "
            "cómo una persona utiliza el sistema para cumplir sus tareas. No explica el código ni el diseño "
            "interno de la base de datos. Explica <i>qué hacer en la pantalla</i> para lograr un resultado.",
            s["body"],
        )
    )
    story.append(
        Paragraph(
            "Ejemplo de pregunta que responde: <i>“¿Cómo doy de alta un alumno y genero su constancia?”</i> "
            "No responde: <i>“¿En qué tabla se guarda el folio y qué índice tiene?”</i> Eso va en el manual técnico.",
            s["example"],
        )
    )
    story.append(Paragraph("Objetivos del manual de usuario", s["h2"]))
    story.append(
        bullets(
            [
                "Reducir la curva de aprendizaje del sistema.",
                "Estandarizar el uso (todos siguen el mismo procedimiento).",
                "Disminuir tickets de soporte por dudas básicas.",
                "Servir como material de capacitación y evidencia de entrega.",
                "Documentar reglas de negocio visibles: “solo el líder puede…”, “el PDF pesa máximo…”.",
            ],
            s,
        )
    )
    story.append(Paragraph("Qué NO debe ser", s["h2"]))
    story.append(
        bullets(
            [
                "Un dump de capturas sin explicación.",
                "Un documento lleno de términos de programación (variable, endpoint, foreign key) si el lector no es técnico.",
                "Una copia del código o del script SQL.",
                "Un texto desactualizado que muestra menús que ya no existen.",
            ],
            s,
        )
    )

    story.append(Paragraph("Características del manual de usuario", s["h2"]))
    story.append(
        bullets(
            [
                "<b>Orientado a tareas:</b> cada sección responde “cómo hago X”, no “cómo está programado X”.",
                "<b>Lenguaje cotidiano:</b> usa los nombres que ve el usuario en pantalla (botones, menús, mensajes).",
                "<b>Secuencial y numerado:</b> procedimientos en pasos 1, 2, 3… fáciles de seguir.",
                "<b>Visual:</b> capturas, recuadros de “resultado esperado” y avisos de precaución.",
                "<b>Autocontenido:</b> el lector no necesita abrir el código ni preguntar al programador para operar.",
                "<b>Versionado con la UI:</b> si cambia un menú, cambia el manual.",
                "<b>Incluye recuperación:</b> errores frecuentes y qué hacer cuando algo falla en el uso diario.",
            ],
            s,
        )
    )
    story.append(Paragraph("Ventajas del manual de usuario", s["h2"]))
    story.append(
        bullets(
            [
                "El usuario gana <b>autonomía</b> y reduce llamadas o mensajes al equipo de desarrollo.",
                "Acelera la <b>capacitación</b> de personal nuevo o de alumnos que usan el sistema por primera vez.",
                "Estandariza el uso: todos siguen el mismo procedimiento (menos errores de captura).",
                "Sirve como <b>evidencia de entrega</b> en proyectos escolares y como material de soporte de primer nivel.",
                "Disminuye la carga del programador en dudas repetitivas (“¿dónde se sube el PDF?”).",
                "Mejora la percepción de calidad: un sistema documentado se siente más profesional.",
            ],
            s,
        )
    )
    story.append(Paragraph("Desventajas o limitaciones del manual de usuario", s["h2"]))
    story.append(
        bullets(
            [
                "Se <b>desactualiza rápido</b> si la interfaz cambia y nadie revisa el documento.",
                "<b>No sustituye</b> al manual técnico: no sirve para instalar servidores, migrar BD o depurar.",
                "Mal redactado (pasos ambiguos o capturas viejas) <b>confunde más</b> que ayudar.",
                "Requiere tiempo de elaboración, revisión con usuarios reales y mantenimiento continuo.",
                "Si es demasiado largo sin índice, el usuario no lo consulta.",
                "No resuelve problemas de diseño del sistema: documentar un flujo malo no lo vuelve bueno.",
            ],
            s,
        )
    )

    story.append(Paragraph("4. Manual técnico: concepto", s["h1"]))
    story.append(
        Paragraph(
            "El <b>manual técnico</b> documenta la construcción y el mantenimiento del sistema. Está pensado "
            "para desarrolladores, administradores de sistemas, soporte de segundo nivel o el docente que "
            "evalúa la ingeniería del proyecto. Aquí sí caben diagramas de arquitectura, diccionario de datos, "
            "comandos de despliegue, variables de entorno y procedimientos de respaldo.",
            s["body"],
        )
    )
    story.append(
        Paragraph(
            "Ejemplo de pregunta que responde: <i>“¿Qué necesito instalar para levantar el backend y cómo "
            "migro la base?”</i> También: <i>“¿Qué hace el módulo de calificaciones y dónde está la lógica "
            "de firmas?”</i>",
            s["example"],
        )
    )
    story.append(Paragraph("Objetivos del manual técnico", s["h2"]))
    story.append(
        bullets(
            [
                "Permitir instalar el sistema en un entorno limpio siguiendo pasos reproducibles.",
                "Explicar la arquitectura: capas, módulos, flujo de datos.",
                "Describir el modelo de datos y las reglas importantes.",
                "Facilitar el mantenimiento: logs, errores conocidos, cómo publicar una nueva versión.",
                "Dejar constancia de decisiones técnicas (por qué se usó X tecnología o X patrón).",
            ],
            s,
        )
    )

    story.append(Paragraph("Características del manual técnico", s["h2"]))
    story.append(
        bullets(
            [
                "<b>Orientado a construcción y operación técnica:</b> arquitectura, datos, despliegue, seguridad.",
                "<b>Lenguaje preciso:</b> nombres de archivos, comandos, puertos, variables, versiones de runtime.",
                "<b>Reproducible:</b> otro técnico debe poder montar el sistema solo con el manual y el repositorio.",
                "<b>Diagramático:</b> arquitectura, modelo entidad-relación, flujos de autenticación o de datos.",
                "<b>Con control de cambios:</b> historial de revisiones alineado a releases del software.",
                "<b>Incluye supuestos:</b> “se asume Windows 10+, puerto libre, MySQL 8…”.",
                "<b>Cubre el ciclo de vida:</b> instalación, respaldo, actualización, troubleshooting.",
            ],
            s,
        )
    )
    story.append(Paragraph("Ventajas del manual técnico", s["h2"]))
    story.append(
        bullets(
            [
                "Reduce el <b>riesgo de persona única</b>: el conocimiento no se va con quien programó.",
                "Permite <b>instalar y desplegar</b> en otra máquina o laboratorio sin ensayo y error.",
                "Acelera el ingreso de nuevos integrantes al equipo de desarrollo.",
                "Facilita auditorías, revisiones docentes y soporte de segundo nivel.",
                "Disminuye regresiones: al documentar dependencias y pasos de release se olvidan menos cosas.",
                "Sirve de base para ampliar el sistema (nuevos módulos) sin romper lo existente.",
            ],
            s,
        )
    )
    story.append(Paragraph("Desventajas o limitaciones del manual técnico", s["h2"]))
    story.append(
        bullets(
            [
                "Exige <b>más tiempo y disciplina</b> que un tutorial informal.",
                "Si no se versiona, queda <b>obsoleto</b> y genera errores al seguir pasos viejos.",
                "El exceso de detalle sin estructura lo vuelve ilegible (peor que un resumen claro).",
                "No enseña al usuario final a operar pantallas: ese rol es del manual de usuario.",
                "Puede incluir información sensible (claves de ejemplo, IPs); hay que cuidar qué se publica.",
                "Sin prueba de los comandos documentados, puede “mentir” y frustrar al equipo.",
            ],
            s,
        )
    )

    story.append(fig(paths["dos-manuales.png"], "Figura 1. Manual de usuario frente a manual técnico.", s, ratio=0.44))
    story.append(fig(paths["audiencias.png"], "Figura 2. Audiencias típicas de la documentación.", s, ratio=0.40))
    story.append(fig(paths["ventajas.png"], "Figura 3. Ventajas y límites de cada tipo de manual.", s, ratio=0.51))

    story.append(CondPageBreak(40 * mm))
    story.append(Paragraph("5. Diferencias esenciales", s["h1"]))
    story.append(
        Paragraph(
            "Aunque ambos hablan del mismo software, cambian el <b>público</b>, el <b>lenguaje</b>, el "
            "<b>nivel de detalle</b> y el <b>criterio de éxito</b>. Confundirlos produce documentos inútiles: "
            "un “manual de usuario” con SQL asusta al operador; un “manual técnico” solo con capturas de "
            "pantalla no sirve para mantener el sistema.",
            s["body"],
        )
    )
    story.append(fig(paths["comparativa.png"], "Figura 4. Comparativa de aspectos clave.", s, ratio=0.48))

    data = [
        [Paragraph("<b>Pregunta</b>", s["h3"]), Paragraph("<b>Usuario</b>", s["h3"]), Paragraph("<b>Técnico</b>", s["h3"])],
        [
            Paragraph("¿Cómo inicio sesión?", s["body"]),
            Paragraph("Sí, con pasos y captura", s["body"]),
            Paragraph("Solo si afecta roles/JWT/sesión", s["body"]),
        ],
        [
            Paragraph("¿Qué tablas hay?", s["body"]),
            Paragraph("No (salvo nombres visibles)", s["body"]),
            Paragraph("Sí, con relaciones y campos", s["body"]),
        ],
        [
            Paragraph("¿Cómo genero el .exe?", s["body"]),
            Paragraph("No", s["body"]),
            Paragraph("Sí, comandos y flags", s["body"]),
        ],
        [
            Paragraph("¿Qué hago si olvidé la contraseña?", s["body"]),
            Paragraph("Sí, procedimiento de usuario", s["body"]),
            Paragraph("Sí, reset en BD / admin", s["body"]),
        ],
    ]
    table = Table(data, colWidths=[58 * mm, 55 * mm, 55 * mm])
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), HexColor("#fff7ed")),
                ("BACKGROUND", (0, 1), (-1, -1), PAPER),
                ("BOX", (0, 0), (-1, -1), 0.6, LINE),
                ("INNERGRID", (0, 0), (-1, -1), 0.4, LINE),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(table)
    story.append(Spacer(1, 6))

    story.append(CondPageBreak(45 * mm))
    story.append(Paragraph("6. Conformación correcta de un manual", s["h1"]))
    story.append(
        Paragraph(
            "La <b>conformación</b> es la forma en que el documento se arma: qué partes lo componen y en "
            "qué orden, para que esté completo, localizable y usable. Un archivo con capturas sueltas "
            "no está bien conformado. Un manual correcto combina <b>identificación</b>, <b>cuerpo</b>, "
            "<b>apoyos visuales</b>, <b>cierre</b> y <b>control de calidad</b>.",
            s["body"],
        )
    )
    story.append(fig(paths["conformacion.png"], "Figura 5. Partes de la conformación correcta.", s, ratio=0.46))
    story.append(Paragraph("Elementos de conformación (ambos manuales)", s["h2"]))
    story.append(
        bullets(
            [
                "<b>Identificación:</b> portada con nombre del sistema, versión del software, versión del manual, fecha, autores, institución.",
                "<b>Índice o tabla de contenido:</b> permite saltar a la sección necesaria.",
                "<b>Introducción / objetivo / alcance:</b> para quién es y qué cubre (y qué no).",
                "<b>Cuerpo estructurado:</b> capítulos o módulos numerados, del uso general a lo específico (usuario) o de arquitectura a detalle (técnico).",
                "<b>Apoyos:</b> capturas, diagramas, tablas de parámetros, ejemplos de comandos o de pantallas.",
                "<b>Cierre:</b> glosario, FAQ o troubleshooting, anexos, historial de cambios, contacto.",
                "<b>Calidad:</b> revisión ortográfica, prueba con un lector real, coherencia de versión UI/código.",
            ],
            s,
        )
    )
    story.append(Paragraph("Conformación correcta del manual de usuario", s["h2"]))
    story.append(
        bullets(
            [
                "Portada + índice + introducción breve.",
                "Requisitos y acceso/instalación para el operador.",
                "Primeros pasos (login y mapa de la pantalla principal).",
                "Procedimientos por módulo (objetivo → precondiciones → pasos → resultado).",
                "Errores comunes / FAQ orientados al uso diario.",
                "Glosario sencillo + canal de soporte.",
                "Capturas actualizadas junto a los pasos (no al final sin referencia).",
            ],
            s,
        )
    )
    story.append(Paragraph("Conformación correcta del manual técnico", s["h2"]))
    story.append(
        bullets(
            [
                "Portada + control de versiones (tabla de revisiones).",
                "Alcance, arquitectura y diagrama general.",
                "Requisitos, dependencias y variables de entorno.",
                "Modelo de datos / diccionario y reglas importantes.",
                "Instalación, build, despliegue y verificación post-instalación.",
                "Módulos, APIs o interfaces internas relevantes.",
                "Seguridad, respaldos, logs y troubleshooting.",
                "Anexos: scripts, checklist de release, credenciales de ejemplo no productivas.",
            ],
            s,
        )
    )
    story.append(
        Paragraph(
            "<b>Criterio de “bien conformado”:</b> otra persona del público objetivo puede completar "
            "una tarea clave (usar una función o instalar el sistema) sin preguntar al autor. Si no puede, "
            "faltan partes, claridad o pruebas del documento.",
            s["note"],
        )
    )

    story.append(CondPageBreak(45 * mm))
    story.append(Paragraph("7. Estructura básica del manual de usuario", s["h1"]))
    story.append(
        Paragraph(
            "No existe una norma única obligatoria, pero en proyectos escolares y de software de gestión "
            "la siguiente estructura cubre lo esencial y se entiende con rapidez. Cada sección debe poder "
            "leerse de forma independiente: alguien puede ir directo a “Reportes” sin leer todo el documento. "
            "Esta estructura es la concreción de la conformación correcta vista arriba.",
            s["body"],
        )
    )
    story.append(fig(paths["estructura-usuario.png"], "Figura 6. Estructura sugerida del manual de usuario.", s, ratio=0.51))

    story.append(Paragraph("7.1 Portada e identificación", s["h2"]))
    story.append(
        Paragraph(
            "Incluye nombre del sistema, versión (por ejemplo 1.0 o 2026.03), nombre del equipo o empresa, "
            "institución, fecha y, si aplica, clasificación (interno / público). La versión del manual debe "
            "coincidir con la versión del software que describe.",
            s["body"],
        )
    )
    story.append(Paragraph("7.2 Introducción y objetivo", s["h2"]))
    story.append(
        Paragraph(
            "Explica en un párrafo para qué existe el sistema (“gestionar alumnos y calificaciones del "
            "módulo X”), a quién va dirigido (docentes, alumnos, administrativos) y qué se logrará al "
            "terminar de leer el manual. Evita publicidad vacía; sé concreto.",
            s["body"],
        )
    )
    story.append(Paragraph("7.3 Requisitos e instalación / acceso", s["h2"]))
    story.append(
        Paragraph(
            "Para una app .exe: sistema operativo, memoria recomendada, cómo copiar y abrir el ejecutable. "
            "Para un sistema web: navegador recomendado y URL. Indica si necesita internet, usuario y "
            "contraseña inicial, y qué hacer en el primer ingreso (cambiar clave).",
            s["body"],
        )
    )
    story.append(Paragraph("7.4 Primeros pasos", s["h2"]))
    story.append(
        Paragraph(
            "Describe el login, la pantalla principal y la navegación (menú lateral, pestañas, botones "
            "principales). Un mapa mental breve ayuda: “Desde Inicio puedes ir a Alumnos, Calificaciones "
            "o Reportes”.",
            s["body"],
        )
    )
    story.append(Paragraph("7.5 Funciones por módulo (el corazón del manual)", s["h2"]))
    story.append(
        Paragraph(
            "Cada función importante se documenta como un procedimiento numerado. Usa el patrón:",
            s["body"],
        )
    )
    story.append(
        bullets(
            [
                "<b>Objetivo:</b> qué se logra.",
                "<b>Precondiciones:</b> permisos o datos previos necesarios.",
                "<b>Pasos:</b> 1, 2, 3… con el nombre exacto del botón o menú.",
                "<b>Resultado esperado:</b> mensaje o pantalla que confirma el éxito.",
                "<b>Notas:</b> límites (tamaño de PDF, campos obligatorios, horarios).",
            ],
            s,
        )
    )
    story.append(
        Paragraph(
            "<b>Ejemplo (usuario):</b> “Para subir el PDF del glosario: 1) Entra como líder. 2) Abre "
            "Glosario bilingüe. 3) Marca las casillas de revisión. 4) Elige el PDF (máx. 3 MB). "
            "5) Confirma. Verás el nombre del archivo y quién lo subió.”",
            s["example"],
        )
    )
    story.append(Paragraph("7.6 Errores comunes y FAQ", s["h2"]))
    story.append(
        Paragraph(
            "Lista los mensajes reales del sistema (“archivo demasiado grande”, “sesión expirada”) y la "
            "acción recomendada. La FAQ responde dudas humanas: “¿Puedo corregir después de enviar?”, "
            "“¿Quién ve mi calificación?”.",
            s["body"],
        )
    )
    story.append(Paragraph("7.7 Glosario y soporte", s["h2"]))
    story.append(
        Paragraph(
            "Define términos del dominio (parcial, firma, SCRUM, líder de equipo) en lenguaje sencillo. "
            "Cierra con canal de soporte: correo del administrador, horario, o botón “Ayuda” dentro del sistema.",
            s["body"],
        )
    )

    story.append(CondPageBreak(45 * mm))
    story.append(Paragraph("8. Estructura básica del manual técnico", s["h1"]))
    story.append(
        Paragraph(
            "El manual técnico es más denso. Debe permitir que un desarrollador nuevo reproduzca el entorno "
            "y entienda el diseño sin adivinar. La estructura siguiente es una base sólida para proyectos "
            "académicos y para sistemas reales de tamaño pequeño o mediano.",
            s["body"],
        )
    )
    story.append(fig(paths["estructura-tecnico.png"], "Figura 7. Estructura sugerida del manual técnico.", s, ratio=0.51))

    story.append(Paragraph("8.1 Portada y control de versiones", s["h2"]))
    story.append(
        Paragraph(
            "Además de la identificación del sistema, agrega una tabla de revisiones: fecha, autor, "
            "cambio (“v1.1 — se documentó endpoint de calificaciones”). Esto evita que alguien trabaje "
            "con un manual obsoleto.",
            s["body"],
        )
    )
    story.append(Paragraph("8.2 Alcance y arquitectura", s["h2"]))
    story.append(
        Paragraph(
            "Describe qué incluye y qué no incluye el sistema. Presenta la arquitectura: por ejemplo "
            "frontend React + backend Express + MySQL; o app Tkinter + SQLite. Un diagrama de bloques "
            "(cliente → API → base de datos → almacenamiento de archivos) vale más que tres páginas de prosa.",
            s["body"],
        )
    )
    story.append(Paragraph("8.3 Requisitos técnicos y dependencias", s["h2"]))
    story.append(
        Paragraph(
            "Lista sistema operativo, versión de Python/Node, gestores de paquetes, variables de entorno, "
            "puertos (3000, 5432, etc.) y servicios externos (GitHub API, correo). Incluye "
            "<font face='Courier'>requirements.txt</font>, <font face='Courier'>package.json</font> "
            "o el comando para instalar dependencias.",
            s["body"],
        )
    )
    story.append(Paragraph("8.4 Modelo de datos", s["h2"]))
    story.append(
        Paragraph(
            "Documenta entidades principales, claves, relaciones y reglas (unique, cascadas, soft delete). "
            "Un diccionario de datos breve (campo, tipo, descripción) evita malentendidos. Si hay migraciones "
            "(Prisma, Flask-Migrate, etc.), indica cómo aplicarlas.",
            s["body"],
        )
    )
    story.append(Paragraph("8.5 Instalación, build y despliegue", s["h2"]))
    story.append(
        Paragraph(
            "Pasos reproducibles: clonar repo, crear .env, migrar BD, correr servidor, generar build o .exe. "
            "Separa entornos (desarrollo / producción). Si usas PyInstaller, documenta el comando exacto "
            "y las banderas (--onefile, --noconsole, --icon).",
            s["body"],
        )
    )
    story.append(
        Paragraph(
            "<b>Ejemplo (técnico):</b> “Backend: <font face='Courier'>npm i && npx prisma migrate deploy && "
            "npm run start</font>. Frontend: <font face='Courier'>npm i && npm run build</font>. "
            "Variable obligatoria: <font face='Courier'>DATABASE_URL</font>.”",
            s["example"],
        )
    )
    story.append(Paragraph("8.6 Módulos, APIs e integraciones", s["h2"]))
    story.append(
        Paragraph(
            "Por cada módulo relevante: responsabilidad, archivos principales, endpoints (método, ruta, "
            "payload, respuesta) y permisos. Si hay webhooks, colas o APIs de terceros, documenta tokens, "
            "límites y manejo de errores.",
            s["body"],
        )
    )
    story.append(Paragraph("8.7 Seguridad, respaldos y operación", s["h2"]))
    story.append(
        Paragraph(
            "Roles y permisos, almacenamiento de contraseñas (hash), CORS, validación de entradas, "
            "política de archivos subidos. Procedimiento de backup/restore de la BD y de archivos. "
            "Rotación de secretos y qué hacer ante un incidente básico.",
            s["body"],
        )
    )
    story.append(Paragraph("8.8 Mantenimiento y troubleshooting", s["h2"]))
    story.append(
        Paragraph(
            "Dónde están los logs, errores conocidos (“rate limit de GitHub”, “PDF > 8 MB”), cómo "
            "reprocesar una cola, cómo republicar calificaciones, checklist de release. Esta sección "
            "ahorra horas cuando algo falla en producción o en la demo.",
            s["body"],
        )
    )

    story.append(CondPageBreak(40 * mm))
    story.append(Paragraph("9. Buenas prácticas de redacción", s["h1"]))
    story.append(Paragraph("Para el manual de usuario", s["h2"]))
    story.append(
        bullets(
            [
                "Usa verbos en imperativo o segunda persona: “Haz clic en Guardar”, “Elige el archivo”.",
                "Numera los pasos; no mezcles tres acciones en una sola oración.",
                "Muestra el resultado esperado después de cada procedimiento importante.",
                "Emplea capturas reales, recortadas y con la UI actual (no mockups viejos).",
                "Evita tecnicismos o explícalos en el glosario la primera vez.",
            ],
            s,
        )
    )
    story.append(Paragraph("Para el manual técnico", s["h2"]))
    story.append(
        bullets(
            [
                "Prefiere comandos copiables y rutas exactas de archivos.",
                "Documenta supuestos: “se asume Windows 10+, puerto 3000 libre”.",
                "Separa lo normativo (“debe”) de lo recomendado (“conviene”).",
                "Incluye diagramas: arquitectura, ER, flujo de autenticación.",
                "Mantén un changelog alineado con el repositorio (tags/releases).",
            ],
            s,
        )
    )
    story.append(
        Paragraph(
            "<b>Estilo:</b> párrafos cortos, títulos descriptivos, listas para procedimientos, tablas "
            "para parámetros. Un manual escaneable se usa; un manual denso sin jerarquía se abandona.",
            s["note"],
        )
    )

    story.append(Paragraph("10. Errores comunes al elaborar manuales", s["h1"]))
    story.append(
        bullets(
            [
                "<b>Copiar y pegar el código</b> en el manual de usuario: el lector no lo necesita y se pierde.",
                "<b>Olvidar la versión:</b> nadie sabe si el documento corresponde al sistema actual.",
                "<b>Pasos ambiguos:</b> “configura la base” sin decir cómo ni con qué valores.",
                "<b>Solo texto sin ejemplos:</b> especialmente en el manual de usuario.",
                "<b>Manual técnico sin cómo instalar:</b> describe la idea pero no se puede reproducir.",
                "<b>No probar el manual:</b> pídele a alguien que no conoce el sistema que lo siga.",
            ],
            s,
        )
    )

    story.append(Paragraph("11. Relación con la entrega del proyecto", s["h1"]))
    story.append(
        Paragraph(
            "En proyectos escolares (y en muchos profesionales) la entrega no es solo el .exe o el URL. "
            "Se espera un paquete: código, instalador o acceso, <b>manual de usuario</b> y <b>manual técnico</b>. "
            "El primero demuestra que el sistema se puede operar; el segundo, que se puede mantener. "
            "Juntos evidencian madurez de ingeniería y de comunicación.",
            s["body"],
        )
    )
    story.append(fig(paths["ciclo.png"], "Figura 8. Ciclo de vida de la documentación.", s, ratio=0.37))
    story.append(
        Paragraph(
            "Cada release importante (nueva módulo, cambio de BD, nuevo flujo de login) debe disparar una "
            "actualización de ambos manuales o, al menos, una nota de “cambios en esta versión”.",
            s["body"],
        )
    )

    story.append(Paragraph("12. Plantilla mínima recomendada (resumen)", s["h1"]))
    story.append(Paragraph("Manual de usuario — índice mínimo", s["h3"]))
    story.append(
        bullets(
            [
                "Portada (sistema, versión, fecha, autores)",
                "Introducción y destinatarios",
                "Requisitos y acceso/instalación",
                "Inicio de sesión y pantalla principal",
                "Procedimientos por módulo (con capturas)",
                "Mensajes de error y FAQ",
                "Glosario y contacto de soporte",
            ],
            s,
        )
    )
    story.append(Paragraph("Manual técnico — índice mínimo", s["h3"]))
    story.append(
        bullets(
            [
                "Portada y control de versiones",
                "Alcance y arquitectura (diagrama)",
                "Requisitos, dependencias y variables de entorno",
                "Modelo de datos / diccionario",
                "Instalación, build y despliegue",
                "Módulos y APIs principales",
                "Seguridad, respaldos y operación",
                "Troubleshooting y mantenimiento",
            ],
            s,
        )
    )

    story.append(Paragraph("13. Actividad sugerida de clase", s["h1"]))
    story.append(
        bullets(
            [
                "Elige un módulo de tu proyecto (por ejemplo login + un CRUD).",
                "Redacta 1 página de manual de usuario con 5–8 pasos numerados y 2 capturas.",
                "Redacta 1 página de manual técnico: requisitos, comando de arranque y 1 diagrama simple.",
                "Intercambia con otro equipo: ellos deben usar solo tu manual de usuario para completar la tarea.",
                "Anota qué faltó clarificar y mejora el documento (eso es revisión real).",
            ],
            s,
        )
    )

    story.append(Paragraph("14. Cierre", s["h1"]))
    story.append(
        Paragraph(
            "El <b>manual de usuario</b> empodera a quien opera el sistema; el <b>manual técnico</b> "
            "protege al equipo que lo construye y lo mantiene. Conocer sus <b>características</b>, "
            "<b>ventajas</b>, <b>límites</b> y la <b>conformación correcta</b> evita entregar capturas "
            "sueltas o documentos incompletos. Dominar concepto y estructura es una competencia "
            "profesional: saber programar no basta si nadie más puede usar ni sostener lo que programaste.",
            s["body"],
        )
    )
    story.append(Spacer(1, 8))
    story.append(
        Paragraph(
            "CECyTEM Plantel Huixquilucan · Documentación de software · Manual técnico y manual de usuario",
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
