import commonAPI from "./commonAPI"

// get shop status
export const getShopStatusAPI = async (dbCode,reqBody) => {
        return await commonAPI("POST",`/api/General/Post?Con=${dbCode}&Procedure=Proc_API_ShopStatusReport`,reqBody)
    };

// cash closing API
export const cashClosingAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`/api/General/Post?Con=${dbCode}&Procedure=Proc_API_CashClosing`,reqBody)
};

// get Sales Day book data
export const getDayBookFirstPageDataAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`/api/General/Post?Con=${dbCode}&Procedure=Proc_API_SalesDayBook`,reqBody)
};

// get Shops data
export const getShopsDataAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`https://reports.pensoft.in/api/General/Post?Con=${dbCode}&Procedure=Proc_API_Report`,reqBody)
};

// Sales statement report data
export const getSalesStatementReportDataAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`https://reports.pensoft.in/api/General/Post?Con=${dbCode}&Procedure=Proc_API_GetSalesStatement`,reqBody)
};

// Stock report data
export const getStockReportDataAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`https://reports.pensoft.in/api/General/Post?Con=${dbCode}&Procedure=MUSSTOCK_SP_Date`,reqBody,{},{},30000)
};

// Bank cash report data
export const getBankCashReportDataAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`https://reports.pensoft.in/api/General/Post?Con=${dbCode}&Procedure=Proc_API_GetBankCashPaymentStatement`,reqBody)
};

// GRN statement report data
export const getGRNStatementReportDataAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`https://reports.pensoft.in/api/General/Post?Con=${dbCode}&Procedure=Proc_API_GetPurchaseStatement`,reqBody)
};

export const getShopTypeAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`https://reports.pensoft.in/api/General/Post?Con=${dbCode}&Procedure=Proc_API_Report`,reqBody)
};

export const getProductListAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`https://reports.pensoft.in/api/General/Post?Con=${dbCode}&Procedure=MUSSTOCK_SP_Date`,reqBody, {}, {}, 60000)
};

export const getDailyStatementSummaryAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`https://reports.pensoft.in/api/General/Post?Con=${dbCode}&Procedure=sp_Rpt_For_App_DailyStatementSummary_Optical`,reqBody)
};

export const getSalesAndOrderAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`https://reports.pensoft.in/api/General/Post?Con=${dbCode}&Procedure=sp_Rpt_For_App_DailyStatement_Optical`,reqBody)
};

export const getShopSalesReportAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`https://reports.pensoft.in/api/General/Post?Con=${dbCode}&Procedure=sp_Rpt_For_App_ShopWiseSalesSummary`,reqBody)
};

export const getSalesStatementModewiseReportAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`https://reports.pensoft.in/api/General/Post?Con=${dbCode}&Procedure=sp_Rpt_For_App_SalesStatementPayModeWise`,reqBody)
};

export const getShopOrdersReportAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`https://reports.pensoft.in/api/General/Post?Con=${dbCode}&Procedure=sp_Rpt_For_App_ShopWiseOrderSummary`,reqBody)
};

export const getOrdersStatementModewiseReportAPI = async (dbCode,reqBody) => {
    return await commonAPI("POST",`https://reports.pensoft.in/api/General/Post?Con=${dbCode}&Procedure=sp_Rpt_For_App_SalesOrderStatementPayModeWise`,reqBody)
};