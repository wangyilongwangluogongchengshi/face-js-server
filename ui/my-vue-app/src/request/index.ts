const baseUrl = 'http://47.93.137.214/authx-face/api';
export default async (
    apiPath: string,
    method: string,
    params: Record<string, string> | FormData,
    headers?: Record<string, string>,
) => {
    const requestInit: RequestInit = {
        method: method.toLocaleUpperCase(),
        headers: headers || {},
    };
    let url = baseUrl + apiPath;

    if (method == 'get') {
        if (params instanceof FormData) {
            throw new Error('FormData is not supported for GET requests');
        }
        let dataStr = ''; //数据拼接字符串
        Object.keys(params).forEach((key) => {
            dataStr += key + '=' + params[key] + '&';
        });
        if (dataStr !== '') {
            dataStr = dataStr.substr(0, dataStr.lastIndexOf('&'));
            url = url + '?' + dataStr;
        }
    }
    if (method == 'post') {
        if (params instanceof FormData) {
            requestInit.body = params;
        } else {
            requestInit.body = JSON.stringify(params);
        }
    }
    const res = await fetch(url, requestInit);
    return res.json();
};
