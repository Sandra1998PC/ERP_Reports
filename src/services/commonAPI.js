
import axiosInstance from "./axiosInstance";

const commonAPI = async (
    httpMethod,
    url,
    reqBody = {},
    reqHeader = {},
    reqParams = {},
    timeout
) => {

    const reqConfig = {
        method: httpMethod,
        url,
        data: reqBody,
        headers: reqHeader,
        params: reqParams,
        ...(timeout ? { timeout } : {})
    };

    try {
        const response = await axiosInstance(reqConfig);
        return response;
    } catch (error) {
        throw error;
    }
};

export default commonAPI;
