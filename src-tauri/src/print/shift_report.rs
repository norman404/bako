use super::error::PrintError;
use escpos::driver::Driver;
use escpos::printer::Printer;
use escpos::utils::JustifyMode;
use serde::{Deserialize, Serialize};

pub const RECEIPT_COLUMNS: usize = 48;

const PC858_BYTES: [(char, u8); 25] = [
    ('Ç', 0x80),
    ('ü', 0x81),
    ('é', 0x82),
    ('ç', 0x87),
    ('É', 0x90),
    ('Ü', 0x9A),
    ('á', 0xA0),
    ('í', 0xA1),
    ('ó', 0xA2),
    ('ú', 0xA3),
    ('ñ', 0xA4),
    ('Ñ', 0xA5),
    ('ª', 0xA6),
    ('º', 0xA7),
    ('¿', 0xA8),
    ('¡', 0xAD),
    ('«', 0xAE),
    ('»', 0xAF),
    ('Á', 0xB5),
    ('€', 0xD5),
    ('Í', 0xD6),
    ('Ó', 0xE0),
    ('Ú', 0xE9),
    ('°', 0xF8),
    ('·', 0xFA),
];

fn pc858_byte(character: char) -> Option<u8> {
    if character == ' ' || character.is_ascii_graphic() {
        return Some(character as u8);
    }
    PC858_BYTES
        .iter()
        .find(|(mapped, _)| *mapped == character)
        .map(|(_, byte)| *byte)
}

#[derive(Debug, Deserialize, Serialize, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct ShiftReportRow {
    pub label: String,
    pub value: String,
    #[serde(default)]
    pub emphasis: bool,
}

#[derive(Debug, Deserialize, Serialize, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct ShiftReportSection {
    pub heading: Option<String>,
    pub rows: Vec<ShiftReportRow>,
}

#[derive(Debug, Deserialize, Serialize, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct ShiftReportPayload {
    pub title: String,
    pub sections: Vec<ShiftReportSection>,
}

pub(crate) fn to_printable(text: &str) -> String {
    let mut printable = String::with_capacity(text.len());
    for character in text.chars() {
        match character {
            '\u{2012}' | '\u{2013}' | '\u{2014}' | '\u{2212}' => printable.push('-'),
            '\u{00A0}' | '\u{2007}' | '\u{2009}' | '\u{202F}' => printable.push(' '),
            '\u{201C}' | '\u{201D}' => printable.push('"'),
            '\u{2018}' | '\u{2019}' => printable.push('\''),
            '\u{2026}' => printable.push_str("..."),
            supported if pc858_byte(supported).is_some() => printable.push(supported),
            _ => {}
        }
    }
    printable
}

pub(crate) fn encode_pc858(text: &str) -> Vec<u8> {
    to_printable(text).chars().filter_map(pc858_byte).collect()
}

pub(crate) fn two_columns(label: &str, value: &str, width: usize) -> String {
    let value_width = value.chars().count();
    let label: String = label
        .chars()
        .take(width.saturating_sub(value_width + 1))
        .collect();
    let padding = width.saturating_sub(label.chars().count() + value_width);
    format!("{label}{}{value}", " ".repeat(padding))
}

fn map_err(e: escpos::errors::PrinterError) -> PrintError {
    PrintError::TicketGeneration(e.to_string())
}

fn write_line<D: Driver>(printer: &mut Printer<D>, text: &str) -> Result<(), PrintError> {
    printer
        .custom(&encode_pc858(text))
        .map_err(map_err)?
        .feed()
        .map_err(map_err)?;
    Ok(())
}

fn write_section<D: Driver>(
    printer: &mut Printer<D>,
    section: &ShiftReportSection,
) -> Result<(), PrintError> {
    if let Some(heading) = section
        .heading
        .as_deref()
        .map(|heading| to_printable(&heading.to_uppercase()))
        .filter(|heading| !heading.trim().is_empty())
    {
        printer.bold(true).map_err(map_err)?;
        write_line(printer, &heading)?;
        printer.bold(false).map_err(map_err)?;
    }

    for row in &section.rows {
        let line = two_columns(
            &to_printable(&row.label),
            &to_printable(&row.value),
            RECEIPT_COLUMNS,
        );
        printer.bold(row.emphasis).map_err(map_err)?;
        write_line(printer, &line)?;
        printer.bold(false).map_err(map_err)?;
    }

    Ok(())
}

pub fn build_shift_report<D: Driver>(
    printer: &mut Printer<D>,
    payload: &ShiftReportPayload,
) -> Result<(), PrintError> {
    let divider = "-".repeat(RECEIPT_COLUMNS);

    printer
        .init()
        .map_err(map_err)?
        .justify(JustifyMode::CENTER)
        .map_err(map_err)?
        .size(2, 2)
        .map_err(map_err)?
        .bold(true)
        .map_err(map_err)?;
    write_line(printer, &payload.title.to_uppercase())?;
    printer
        .size(1, 1)
        .map_err(map_err)?
        .bold(false)
        .map_err(map_err)?
        .justify(JustifyMode::LEFT)
        .map_err(map_err)?
        .feed()
        .map_err(map_err)?;

    for (index, section) in payload.sections.iter().enumerate() {
        if index > 0 {
            write_line(printer, &divider)?;
        }
        write_section(printer, section)?;
    }

    printer
        .feed()
        .map_err(map_err)?
        .print_cut()
        .map_err(map_err)?;

    Ok(())
}

#[cfg(test)]
mod tests {
    use std::sync::{Arc, Mutex};

    use escpos::driver::Driver;
    use escpos::errors::Result;
    use escpos::printer::Printer;
    use escpos::printer_options::PrinterOptions;
    use escpos::utils::{PageCode, Protocol};

    use super::*;

    #[derive(Clone)]
    struct MockDriver {
        buffer: Arc<Mutex<Vec<u8>>>,
    }

    impl MockDriver {
        fn new() -> Self {
            Self {
                buffer: Arc::new(Mutex::new(Vec::new())),
            }
        }

        fn output(&self) -> String {
            String::from_utf8_lossy(&self.bytes()).to_string()
        }

        fn bytes(&self) -> Vec<u8> {
            self.buffer.lock().unwrap().clone()
        }
    }

    impl Driver for MockDriver {
        fn name(&self) -> String {
            "mock".to_owned()
        }

        fn write(&self, data: &[u8]) -> Result<()> {
            self.buffer.lock().unwrap().extend_from_slice(data);
            Ok(())
        }

        fn read(&self, _buf: &mut [u8]) -> Result<usize> {
            Ok(0)
        }

        fn flush(&self) -> Result<()> {
            Ok(())
        }
    }

    fn pc858_printer(driver: MockDriver) -> Printer<MockDriver> {
        let options = PrinterOptions::new(Some(PageCode::PC858), None, 42);
        Printer::new(driver, Protocol::default(), Some(options))
    }

    fn row(label: &str, value: &str) -> ShiftReportRow {
        ShiftReportRow {
            label: label.to_owned(),
            value: value.to_owned(),
            emphasis: false,
        }
    }

    fn closed_shift_payload() -> ShiftReportPayload {
        ShiftReportPayload {
            title: "Reporte de turno".to_owned(),
            sections: vec![
                ShiftReportSection {
                    heading: None,
                    rows: vec![row("Ordenes", "24"), row("Total vendido", "$4,560.00")],
                },
                ShiftReportSection {
                    heading: Some("Formas de pago".to_owned()),
                    rows: vec![row("Efectivo", "$2,800.00"), row("Tarjeta", "$1,760.00")],
                },
            ],
        }
    }

    // CASE: A shift label or date carries typographic punctuation from Intl or user input.
    // VALIDATES: Dashes, special spaces, quotes and ellipsis become their ASCII equivalents.
    #[test]
    fn to_printable_replaces_typographic_punctuation_with_ascii() {
        // Arrange
        let text = "Turno \u{2014} 8:00\u{202F}p.m. \u{2212}$10 \u{201C}caja\u{201D}\u{2026}";

        // Act
        let printable = to_printable(text);

        // Assert
        assert_eq!(printable, "Turno - 8:00 p.m. -$10 \"caja\"...");
    }

    // CASE: A label mixes Spanish letters and an inverted question mark with an emoji and a tab.
    // VALIDATES: Characters PC858 can print survive and the rest are dropped instead of printing garbage.
    #[test]
    fn to_printable_keeps_spanish_letters_and_drops_unprintable_characters() {
        // Arrange
        let text = "Café\u{2615} Niño\t¿Señal?";

        // Act
        let printable = to_printable(text);

        // Assert
        assert_eq!(printable, "Café Niño¿Señal?");
    }

    // CASE: A short label and an amount are laid out on an 80 mm receipt.
    // VALIDATES: The line fills exactly 48 columns with the amount flush right.
    #[test]
    fn two_columns_aligns_value_to_the_right_edge() {
        // Arrange
        let (label, value) = ("Órdenes", "24");

        // Act
        let line = two_columns(label, value, RECEIPT_COLUMNS);

        // Assert
        assert_eq!(line.chars().count(), RECEIPT_COLUMNS);
        assert!(line.starts_with("Órdenes "));
        assert!(line.ends_with(" 24"));
    }

    // CASE: A label is longer than the space left by its amount.
    // VALIDATES: The label is cut so the amount stays on the same line instead of wrapping.
    #[test]
    fn two_columns_truncates_long_label_to_keep_value_on_the_line() {
        // Arrange
        let label = "A".repeat(60);

        // Act
        let line = two_columns(&label, "$4,560.00", RECEIPT_COLUMNS);

        // Assert
        assert_eq!(line.chars().count(), RECEIPT_COLUMNS);
        assert!(line.ends_with("A $4,560.00"));
    }

    // CASE: A closed shift report is printed on the receipt printer.
    // VALIDATES: Headings are uppercase, rows are two-column lines and no sale-receipt chrome is printed.
    #[test]
    fn build_shift_report_prints_summary_rows_without_sale_receipt_lines() {
        // Arrange
        let driver = MockDriver::new();
        let mut printer = pc858_printer(driver.clone());

        // Act
        build_shift_report(&mut printer, &closed_shift_payload()).unwrap();

        // Assert
        let output = driver.output();
        assert!(output.contains("REPORTE DE TURNO"));
        assert!(output.contains("FORMAS DE PAGO"));
        assert!(output.contains(&two_columns("Efectivo", "$2,800.00", RECEIPT_COLUMNS)));
        assert!(output.contains(&"-".repeat(RECEIPT_COLUMNS)));
        assert!(!output.contains("x $0.00"));
        assert!(!output.contains("Ticket #"));
        assert!(!output.contains("Payment:"));
        assert!(!output.contains("Thank you"));
    }

    // CASE: A line mixes ASCII, Spanish letters, the inverted question mark and a minus sign.
    // VALIDATES: ASCII keeps its own byte and Spanish letters use their real CP858 positions.
    #[test]
    fn encode_pc858_maps_ascii_and_spanish_letters_to_cp858_bytes() {
        // Arrange
        let text = "¿Sí? Ñ -$1";

        // Act
        let bytes = encode_pc858(text);

        // Assert
        assert_eq!(
            bytes,
            vec![0xA8, b'S', 0xA1, b'?', b' ', 0xA5, b' ', b'-', b'$', b'1']
        );
    }

    // CASE: The title and a date value contain an em dash, a narrow no-break space and an ñ.
    // VALIDATES: No UTF-8 multibyte sequence reaches the printer, hyphens stay ASCII and Ñ uses its PC858 byte.
    #[test]
    fn build_shift_report_sends_only_pc858_bytes() {
        // Arrange
        let driver = MockDriver::new();
        let mut printer = pc858_printer(driver.clone());
        let payload = ShiftReportPayload {
            title: "Turno \u{2014} mañana".to_owned(),
            sections: vec![ShiftReportSection {
                heading: None,
                rows: vec![row("Inicio", "01/08/2026 08:00\u{202F}a.m.")],
            }],
        };

        // Act
        build_shift_report(&mut printer, &payload).unwrap();

        // Assert
        let bytes = driver.bytes();
        assert!(
            !bytes.contains(&0xE2),
            "UTF-8 punctuation leaked: {:?}",
            bytes
        );
        assert!(
            !bytes.contains(&0xF0),
            "hyphen was remapped to the soft hyphen byte"
        );
        assert!(
            bytes.contains(&0xA5),
            "Ñ should be encoded as 0xA5 in PC858"
        );
    }
}
