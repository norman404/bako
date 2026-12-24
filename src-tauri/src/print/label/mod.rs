use crate::print::error::PrintError;
use crate::print::ticket::CommandItem;

pub const DEFAULT_LABEL_WIDTH_MM: u32 = 40;
pub const DEFAULT_LABEL_HEIGHT_MM: u32 = 30;
pub const DEFAULT_LABEL_GAP_MM: u32 = 2;

#[derive(Debug, Clone)]
pub struct LabelPayload {
    pub name_label: String,
    pub order_name: Option<String>,
    pub header_text: String,
    pub items: Vec<CommandItem>,
    pub width_mm: Option<u32>,
    pub height_mm: Option<u32>,
    pub gap_mm: Option<u32>,
}

impl LabelPayload {
    fn name_line(&self) -> Option<String> {
        self.order_name
            .as_deref()
            .filter(|order_name| !order_name.is_empty())
            .map(|order_name| format!("{}: {}", self.name_label, order_name))
    }
}

#[derive(Debug, Clone, Copy)]
pub enum LabelLanguage {
    Tspl,
    Zpl,
    Epl,
    Cpcl,
}

impl LabelLanguage {
    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "tspl" => Some(LabelLanguage::Tspl),
            "zpl" => Some(LabelLanguage::Zpl),
            "epl" => Some(LabelLanguage::Epl),
            "cpcl" => Some(LabelLanguage::Cpcl),
            _ => None,
        }
    }
}

pub fn build_label_bytes(
    payload: &LabelPayload,
    language: LabelLanguage,
) -> Result<Vec<u8>, PrintError> {
    match language {
        LabelLanguage::Tspl => tspl::build_label_bytes(payload),
        LabelLanguage::Zpl => zpl::build_label_bytes(payload),
        LabelLanguage::Epl => epl::build_label_bytes(payload),
        LabelLanguage::Cpcl => cpcl::build_label_bytes(payload),
    }
}

pub fn build_test_label(language: LabelLanguage, title: &str) -> Vec<u8> {
    match language {
        LabelLanguage::Tspl => tspl::build_test_label(title),
        LabelLanguage::Zpl => zpl::build_test_label(title),
        LabelLanguage::Epl => epl::build_test_label(title),
        LabelLanguage::Cpcl => cpcl::build_test_label(title),
    }
}

pub mod cpcl;
pub mod epl;
pub mod raster;
pub mod tspl;
pub mod zpl;
