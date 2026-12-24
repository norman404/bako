use super::error::PrintError;
use escpos::driver::Driver;
use escpos::printer::Printer;
use escpos::utils::JustifyMode;
use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct TicketItemModifier {
    pub group_name: String,
    pub option_name: Option<String>,
    pub text_value: Option<String>,
}

#[derive(Debug, Deserialize, Serialize, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct TicketItemChild {
    pub name: String,
    pub quantity: u32,
}

#[derive(Debug, Deserialize, Serialize, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct TicketItem {
    pub name: String,
    pub quantity: u32,
    pub unit_price: u32,
    pub modifiers: Vec<TicketItemModifier>,
    /// Promotion discount already subtracted from this line, in cents.
    #[serde(default)]
    pub discount: u32,
    #[serde(default)]
    pub discount_label: Option<String>,
    /// Products included in a composite item, printed under it.
    #[serde(default)]
    pub children: Vec<TicketItemChild>,
}

#[derive(Debug, Deserialize, Serialize, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct TicketDiscount {
    pub name: String,
    pub amount: u32,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct TicketPayment {
    pub method: String,
    pub method_label: String,
    pub amount: u32,
    pub cash_received: Option<u32>,
}

#[derive(Debug, Deserialize, Serialize, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct TicketLabels {
    pub ticket: String,
    pub name: String,
    pub payment: String,
    pub subtotal: String,
    pub total: String,
    pub paid: String,
    pub change: String,
    pub promo: String,
    pub footer: String,
}

#[derive(Debug, Deserialize, Serialize, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct TicketPayload {
    pub labels: TicketLabels,
    pub order_name: Option<String>,
    pub ticket_number: u32,
    pub created_at: String,
    pub total: u32,
    pub items: Vec<TicketItem>,
    pub payments: Vec<TicketPayment>,
    /// One entry per applied promotion; empty for sales without promotions.
    #[serde(default)]
    pub discounts: Vec<TicketDiscount>,
}

fn format_cents(cents: u32) -> String {
    let dollars = cents / 100;
    let remainder = cents % 100;
    format!("${}.{:02}", dollars, remainder)
}

#[derive(Debug, Deserialize, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct CommandItemModifier {
    pub group_name: String,
    pub option_name: Option<String>,
    pub text_value: Option<String>,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct CommandItem {
    pub name: String,
    pub quantity: u32,
    pub modifiers: Vec<CommandItemModifier>,
}

#[derive(Debug, Deserialize, Serialize, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct CommandLabels {
    pub name: String,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct CommandPayload {
    pub labels: CommandLabels,
    pub order_name: Option<String>,
    pub header_text: String,
    pub items: Vec<CommandItem>,
}

fn map_err(e: escpos::errors::PrinterError) -> PrintError {
    PrintError::TicketGeneration(e.to_string())
}

pub fn build_ticket<D: Driver>(
    printer: &mut Printer<D>,
    payload: &TicketPayload,
) -> Result<(), PrintError> {
    let labels = &payload.labels;

    // Header
    printer
        .init()
        .map_err(map_err)?
        .size(2, 2)
        .map_err(map_err)?
        .bold(true)
        .map_err(map_err)?
        .justify(JustifyMode::CENTER)
        .map_err(map_err)?
        .writeln("BAKO")
        .map_err(map_err)?
        .size(1, 1)
        .map_err(map_err)?
        .bold(false)
        .map_err(map_err)?
        .writeln(&format!("{} #{:04}", labels.ticket, payload.ticket_number))
        .map_err(map_err)?
        .writeln(&payload.created_at)
        .map_err(map_err)?;

    // Order metadata
    printer.justify(JustifyMode::LEFT).map_err(map_err)?;
    if let Some(order_name) = payload
        .order_name
        .as_deref()
        .filter(|order_name| !order_name.is_empty())
    {
        printer
            .writeln(&format!("{}: {}", labels.name, order_name))
            .map_err(map_err)?;
    }

    // Payment metadata
    for payment in &payload.payments {
        printer
            .writeln(&format!(
                "{}: {} {}",
                labels.payment,
                payment.method_label,
                format_cents(payment.amount)
            ))
            .map_err(map_err)?;
    }

    // Divider
    printer
        .writeln("--------------------------------")
        .map_err(map_err)?;

    // Items
    for item in &payload.items {
        let line_total = item.unit_price * item.quantity;
        printer
            .bold(true)
            .map_err(map_err)?
            .writeln(&item.name)
            .map_err(map_err)?
            .bold(false)
            .map_err(map_err)?
            .writeln(&format!(
                "  {} x {} = {}",
                item.quantity,
                format_cents(item.unit_price),
                format_cents(line_total)
            ))
            .map_err(map_err)?;

        for modifier in &item.modifiers {
            let label = match (&modifier.option_name, &modifier.text_value) {
                (Some(option), Some(text)) => {
                    format!("  - {}: {} — {}", modifier.group_name, option, text)
                }
                (Some(option), None) => format!("  - {}: {}", modifier.group_name, option),
                (None, Some(text)) => format!("  - {}: {}", modifier.group_name, text),
                (None, None) => format!("  - {}", modifier.group_name),
            };
            printer.writeln(&label).map_err(map_err)?;
        }

        for child in &item.children {
            printer
                .writeln(&format!("  · {} x{}", child.name, child.quantity))
                .map_err(map_err)?;
        }

        if item.discount > 0 {
            let label = item.discount_label.as_deref().unwrap_or(&labels.promo);
            printer
                .writeln(&format!("  {} -{}", label, format_cents(item.discount)))
                .map_err(map_err)?;
        }
    }

    // Divider
    printer
        .writeln("--------------------------------")
        .map_err(map_err)?;

    // Totals and cash change
    printer.justify(JustifyMode::RIGHT).map_err(map_err)?;
    if !payload.discounts.is_empty() {
        let discount_total: u32 = payload.discounts.iter().map(|discount| discount.amount).sum();
        printer
            .writeln(&format!(
                "{}: {}",
                labels.subtotal,
                format_cents(payload.total + discount_total)
            ))
            .map_err(map_err)?;
        for discount in &payload.discounts {
            printer
                .writeln(&format!("{}: -{}", discount.name, format_cents(discount.amount)))
                .map_err(map_err)?;
        }
    }
    printer
        .bold(true)
        .map_err(map_err)?
        .writeln(&format!("{}: {}", labels.total, format_cents(payload.total)))
        .map_err(map_err)?
        .bold(false)
        .map_err(map_err)?;

    if payload.payments.len() == 1 {
        if let Some(payment) = payload.payments.first() {
            let paid_amount = payment.cash_received.unwrap_or(payment.amount);
            printer
                .writeln(&format!("{}: {}", labels.paid, format_cents(paid_amount)))
                .map_err(map_err)?;

            if payment.method == "cash" {
                let change = paid_amount.saturating_sub(payload.total);
                if change > 0 {
                    printer
                        .writeln(&format!("{}: {}", labels.change, format_cents(change)))
                        .map_err(map_err)?;
                }
            }
        }
    }

    // Footer
    printer
        .justify(JustifyMode::CENTER)
        .map_err(map_err)?
        .writeln(&labels.footer)
        .map_err(map_err)?
        .print_cut()
        .map_err(map_err)?;

    Ok(())
}

pub fn build_command<D: Driver>(
    printer: &mut Printer<D>,
    payload: &CommandPayload,
) -> Result<(), PrintError> {
    // Header
    printer
        .init()
        .map_err(map_err)?
        .size(1, 1)
        .map_err(map_err)?
        .justify(JustifyMode::CENTER)
        .map_err(map_err)?
        .bold(true)
        .map_err(map_err)?
        .writeln(&payload.header_text)
        .map_err(map_err)?
        .bold(false)
        .map_err(map_err)?
        .justify(JustifyMode::LEFT)
        .map_err(map_err)?;

    if let Some(order_name) = payload
        .order_name
        .as_deref()
        .filter(|order_name| !order_name.is_empty())
    {
        printer
            .writeln(&format!("{}: {}", payload.labels.name, order_name))
            .map_err(map_err)?;
    }

    printer
        .writeln("--------------------------------")
        .map_err(map_err)?;

    // Items
    for item in &payload.items {
        printer
            .bold(true)
            .map_err(map_err)?
            .writeln(&item.name)
            .map_err(map_err)?
            .bold(false)
            .map_err(map_err)?;

        for modifier in &item.modifiers {
            let label = match (&modifier.option_name, &modifier.text_value) {
                (Some(option), Some(text)) => {
                    format!("{}: {} — {}", modifier.group_name, option, text)
                }
                (Some(option), None) => format!("{}: {}", modifier.group_name, option),
                (None, Some(text)) => format!("{}: {}", modifier.group_name, text),
                (None, None) => modifier.group_name.clone(),
            };
            printer.writeln(&label).map_err(map_err)?;
        }
    }

    // Footer
    printer
        .writeln("--------------------------------")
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
    use escpos::utils::Protocol;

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
            let buffer = self.buffer.lock().unwrap();
            String::from_utf8_lossy(&buffer).to_string()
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

    const OLD_ENGLISH_TEXT: [&str; 7] = [
        "Name:",
        "Payment:",
        "Paid:",
        "Change:",
        "Thank you",
        " cash ",
        " card ",
    ];

    fn spanish_labels() -> TicketLabels {
        TicketLabels {
            ticket: "Folio".to_owned(),
            name: "Nombre".to_owned(),
            payment: "Pago".to_owned(),
            subtotal: "Suma".to_owned(),
            total: "Importe".to_owned(),
            paid: "Pagado".to_owned(),
            change: "Cambio".to_owned(),
            promo: "Oferta".to_owned(),
            footer: "Gracias por su compra".to_owned(),
        }
    }

    fn command_labels() -> CommandLabels {
        CommandLabels {
            name: "Nombre".to_owned(),
        }
    }

    fn build_payload_with_modifiers() -> TicketPayload {
        TicketPayload {
            labels: spanish_labels(),
            order_name: None,
            ticket_number: 42,
            created_at: "2026-07-11".to_owned(),
            total: 550,
            items: vec![TicketItem {
                name: "Café".to_owned(),
                quantity: 1,
                unit_price: 300,
                modifiers: vec![
                    TicketItemModifier {
                        group_name: "Nivel de hielo".to_owned(),
                        option_name: Some("Sin hielo".to_owned()),
                        text_value: None,
                    },
                    TicketItemModifier {
                        group_name: "Nota".to_owned(),
                        option_name: None,
                        text_value: Some("bien fría".to_owned()),
                    },
                ],
                ..Default::default()
            }],
            payments: vec![TicketPayment {
                method: "cash".to_owned(),
                method_label: "Efectivo".to_owned(),
                amount: 550,
                cash_received: Some(600),
            }],
            ..Default::default()
        }
    }

    #[test]
    fn build_ticket_renders_order_name_when_present() {
        let driver = MockDriver::new();
        let mut printer = Printer::new(driver.clone(), Protocol::default(), None);
        let payload = TicketPayload {
            order_name: Some("Mesa 4".to_owned()),
            ..build_payload_with_modifiers()
        };

        build_ticket(&mut printer, &payload).unwrap();

        let output = driver.output();
        assert!(output.contains("Nombre: Mesa 4"));
    }

    #[test]
    fn build_ticket_omits_order_name_when_absent() {
        let driver = MockDriver::new();
        let mut printer = Printer::new(driver.clone(), Protocol::default(), None);

        build_ticket(&mut printer, &build_payload_with_modifiers()).unwrap();

        let output = driver.output();
        assert!(!output.contains("Nombre:"));
    }

    #[test]
    fn build_ticket_renders_item_modifiers() {
        let driver = MockDriver::new();
        let mut printer = Printer::new(driver.clone(), Protocol::default(), None);

        build_ticket(&mut printer, &build_payload_with_modifiers()).unwrap();

        let output = driver.output();
        assert!(output.contains("Café"));
        assert!(output.contains("Nivel de hielo: Sin hielo"));
        assert!(output.contains("Nota: bien fría"));
    }

    #[test]
    fn build_ticket_renders_text_only_modifiers() {
        let driver = MockDriver::new();
        let mut printer = Printer::new(driver.clone(), Protocol::default(), None);
        let payload = TicketPayload {
            items: vec![TicketItem {
                name: "Té".to_owned(),
                quantity: 1,
                unit_price: 250,
                modifiers: vec![TicketItemModifier {
                    group_name: "Instrucciones".to_owned(),
                    option_name: None,
                    text_value: Some("sin azúcar".to_owned()),
                }],
                ..Default::default()
            }],
            ..build_payload_with_modifiers()
        };

        build_ticket(&mut printer, &payload).unwrap();

        let output = driver.output();
        assert!(output.contains("Té"));
        assert!(output.contains("Instrucciones: sin azúcar"));
    }

    // CASE: A sale with a 2x1 and a composite promo item is printed.
    // VALIDATES: The receipt shows each discounted line, the composite contents, the subtotal
    // and one line per promotion, so the printed total reconciles with the items.
    #[test]
    fn build_ticket_renders_promotion_discounts_and_composite_children() {
        let driver = MockDriver::new();
        let mut printer = Printer::new(driver.clone(), Protocol::default(), None);
        let payload = TicketPayload {
            total: 8_500,
            items: vec![
                TicketItem {
                    name: "Latte".to_owned(),
                    quantity: 2,
                    unit_price: 5_000,
                    discount: 5_000,
                    discount_label: Some("2x1 Latte".to_owned()),
                    ..Default::default()
                },
                TicketItem {
                    name: "Paquete tarde".to_owned(),
                    quantity: 1,
                    unit_price: 4_500,
                    discount: 1_000,
                    discount_label: Some("Paquete tarde".to_owned()),
                    children: vec![TicketItemChild { name: "Bagel".to_owned(), quantity: 1 }],
                    ..Default::default()
                },
            ],
            discounts: vec![
                TicketDiscount { name: "2x1 Latte".to_owned(), amount: 5_000 },
                TicketDiscount { name: "Paquete tarde".to_owned(), amount: 1_000 },
            ],
            ..build_payload_with_modifiers()
        };

        build_ticket(&mut printer, &payload).unwrap();

        let output = driver.output();
        assert!(output.contains("2x1 Latte -$50.00"));
        assert!(output.contains("· Bagel x1"));
        assert!(output.contains("Suma: $145.00"));
        assert!(output.contains("Paquete tarde: -$10.00"));
        assert!(output.contains("Importe: $85.00"));
    }

    // CASE: A receipt from before promotions existed is reprinted.
    // VALIDATES: Missing discount fields deserialize to "no discount" and no subtotal is printed.
    #[test]
    fn build_ticket_accepts_payloads_without_promotion_fields() {
        let driver = MockDriver::new();
        let mut printer = Printer::new(driver.clone(), Protocol::default(), None);
        let payload: TicketPayload = serde_json::from_str(
            r#"{"labels":{"ticket":"Folio","name":"Nombre","payment":"Pago","subtotal":"Suma",
                "total":"Importe","paid":"Pagado","change":"Cambio","promo":"Oferta","footer":"Gracias"},
                "orderName":null,"ticketNumber":7,"createdAt":"hoy","total":300,
                "items":[{"name":"Café","quantity":1,"unitPrice":300,"modifiers":[]}],
                "payments":[{"method":"card","methodLabel":"Tarjeta","amount":300,"cashReceived":null}]}"#,
        )
        .unwrap();

        build_ticket(&mut printer, &payload).unwrap();

        let output = driver.output();
        assert!(!output.contains("Suma"));
        assert!(output.contains("Importe: $3.00"));
    }

    #[test]
    fn build_ticket_renders_mixed_payments_without_change() {
        let driver = MockDriver::new();
        let mut printer = Printer::new(driver.clone(), Protocol::default(), None);
        let payload = TicketPayload {
            total: 1000,
            payments: vec![
                TicketPayment {
                    method: "cash".to_owned(),
                    method_label: "Efectivo".to_owned(),
                    amount: 350,
                    cash_received: Some(350),
                },
                TicketPayment {
                    method: "card".to_owned(),
                    method_label: "Tarjeta".to_owned(),
                    amount: 650,
                    cash_received: None,
                },
            ],
            ..build_payload_with_modifiers()
        };

        build_ticket(&mut printer, &payload).unwrap();

        let output = driver.output();
        assert!(output.contains("Pago: Efectivo $3.50"));
        assert!(output.contains("Pago: Tarjeta $6.50"));
        assert!(!output.contains("Cambio:"));
    }

    #[test]
    fn build_ticket_renders_cash_change() {
        let driver = MockDriver::new();
        let mut printer = Printer::new(driver.clone(), Protocol::default(), None);

        build_ticket(&mut printer, &build_payload_with_modifiers()).unwrap();

        let output = driver.output();
        assert!(output.contains("Pago: Efectivo $5.50"));
        assert!(output.contains("Pagado: $6.00"));
        assert!(output.contains("Cambio: $0.50"));
    }

    #[test]
    fn build_ticket_renders_card_without_change() {
        let driver = MockDriver::new();
        let mut printer = Printer::new(driver.clone(), Protocol::default(), None);
        let payload = TicketPayload {
            total: 1000,
            payments: vec![TicketPayment {
                method: "card".to_owned(),
                method_label: "Tarjeta".to_owned(),
                amount: 1000,
                cash_received: None,
            }],
            ..build_payload_with_modifiers()
        };

        build_ticket(&mut printer, &payload).unwrap();

        let output = driver.output();
        assert!(output.contains("Pago: Tarjeta $10.00"));
        assert!(!output.contains("Cambio:"));
    }

    // CASE: A shop that works in Spanish prints a named cash sale with a promotion without a name.
    // VALIDATES: Every fixed text on the receipt comes from the payload labels and no English text is left.
    #[test]
    fn build_ticket_prints_only_the_given_labels() {
        // Arrange
        let driver = MockDriver::new();
        let mut printer = Printer::new(driver.clone(), Protocol::default(), None);
        let mut payload = TicketPayload {
            order_name: Some("Mesa 4".to_owned()),
            discounts: vec![TicketDiscount {
                name: "2x1".to_owned(),
                amount: 50,
            }],
            ..build_payload_with_modifiers()
        };
        payload.items[0].discount = 50;

        // Act
        build_ticket(&mut printer, &payload).unwrap();

        // Assert
        let output = driver.output();
        for expected in [
            "BAKO",
            "Folio #0042",
            "Nombre: Mesa 4",
            "Pago: Efectivo $5.50",
            "Oferta -$0.50",
            "Suma: $6.00",
            "Importe: $5.50",
            "Pagado: $6.00",
            "Cambio: $0.50",
            "Gracias por su compra",
        ] {
            assert!(output.contains(expected), "missing {expected:?} in {output:?}");
        }
        for english in OLD_ENGLISH_TEXT.iter().chain(&["Ticket #", "Subtotal:", "Total:", "Promo"]) {
            assert!(!output.contains(english), "found {english:?} in {output:?}");
        }
    }

    // CASE: The frontend sends a receipt without its translated labels.
    // VALIDATES: The payload is rejected instead of printing a fallback language.
    #[test]
    fn ticket_payload_requires_labels() {
        // Arrange
        let json = r#"{"orderName":null,"ticketNumber":7,"createdAt":"hoy","total":300,"items":[],"payments":[]}"#;

        // Act
        let error = serde_json::from_str::<TicketPayload>(json).unwrap_err();

        // Assert
        assert!(error.to_string().contains("missing field `labels`"), "{error}");
    }

    // CASE: The frontend sends a kitchen ticket without its translated labels.
    // VALIDATES: The payload is rejected instead of printing a fallback language.
    #[test]
    fn command_payload_requires_labels() {
        // Arrange
        let json = r#"{"orderName":null,"headerText":"COCINA","items":[]}"#;

        // Act
        let error = serde_json::from_str::<CommandPayload>(json).unwrap_err();

        // Assert
        assert!(error.to_string().contains("missing field `labels`"), "{error}");
    }

    #[test]
    fn build_command_renders_order_name_when_present() {
        let driver = MockDriver::new();
        let mut printer = Printer::new(driver.clone(), Protocol::default(), None);
        let payload = CommandPayload {
            labels: command_labels(),
            order_name: Some("Mesa 4".to_owned()),
            header_text: "COCINA".to_owned(),
            items: vec![],
        };

        build_command(&mut printer, &payload).unwrap();

        let output = driver.output();
        assert!(output.contains("Nombre: Mesa 4"));
    }

    #[test]
    fn build_command_renders_items_without_prices() {
        let driver = MockDriver::new();
        let mut printer = Printer::new(driver.clone(), Protocol::default(), None);
        let payload = CommandPayload {
            labels: command_labels(),
            order_name: None,
            header_text: "COCINA".to_owned(),
            items: vec![
                CommandItem {
                    name: "Taco".to_owned(),
                    quantity: 2,
                    modifiers: vec![CommandItemModifier {
                        group_name: "Salsa".to_owned(),
                        option_name: Some("Roja".to_owned()),
                        text_value: None,
                    }],
                },
                CommandItem {
                    name: "Agua".to_owned(),
                    quantity: 1,
                    modifiers: vec![],
                },
            ],
        };

        build_command(&mut printer, &payload).unwrap();

        let output = driver.output();
        assert!(output.contains("COCINA"));
        assert!(!output.contains("COMANDA"));
        assert!(!output.contains("Ticket #"));
        assert!(!output.contains("Order:"));
        assert!(!output.contains("Nombre:"));
        assert!(!output.contains("Cliente"));
        assert!(output.contains("Taco"));
        assert!(!output.contains("2x Taco"));
        assert!(output.contains("Salsa: Roja"));
        assert!(!output.contains("- Salsa: Roja"));
        assert!(!output.contains("  - "));
        assert!(output.contains("Agua"));
        assert!(!output.contains("1x Agua"));
        assert!(!output.contains("$"));
        assert!(!output.contains("Total"));
    }

    #[test]
    fn build_ticket_encodes_spanish_characters_with_pc858() {
        use escpos::printer_options::PrinterOptions;
        use escpos::utils::PageCode;

        let driver = MockDriver::new();
        let options = PrinterOptions::new(Some(PageCode::PC858), None, 42);
        let mut printer = Printer::new(driver.clone(), Protocol::default(), Some(options));

        let payload = TicketPayload {
            order_name: None,
            ticket_number: 1,
            created_at: "13 jul 2026".to_owned(),
            total: 100,
            items: vec![TicketItem {
                name: "ñoquis".to_owned(),
                quantity: 1,
                unit_price: 100,
                modifiers: vec![],
                ..Default::default()
            }],
            payments: vec![TicketPayment {
                method: "cash".to_owned(),
                method_label: "Efectivo".to_owned(),
                amount: 100,
                cash_received: Some(100),
            }],
            ..Default::default()
        };

        build_ticket(&mut printer, &payload).unwrap();

        let bytes = driver.bytes();
        assert!(
            bytes.contains(&0xA4),
            "ñ should be encoded as 0xA4 in PC858 (got {:?})",
            bytes
        );
    }
}
